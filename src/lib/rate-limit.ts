import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { eq, sql, lt } from "drizzle-orm";

/**
 * Fixed-window rate limiter backed by MySQL, so limits survive process
 * restarts/redeploys and are shared across worker processes — an in-memory
 * Map only protects a single process for as long as it stays up.
 *
 * The upsert always writes an explicit reset_at, so it's unaffected by
 * MySQL's legacy implicit ON UPDATE CURRENT_TIMESTAMP behavior on the first
 * TIMESTAMP column in a table (common on shared hosting where
 * explicit_defaults_for_timestamp defaults to OFF).
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const now = new Date();
  const freshResetAt = new Date(now.getTime() + windowMs);

  await db
    .insert(rateLimits)
    .values({ rlKey: key, count: 1, resetAt: freshResetAt })
    .onDuplicateKeyUpdate({
      set: {
        count: sql`IF(${rateLimits.resetAt} < ${now}, 1, ${rateLimits.count} + 1)`,
        resetAt: sql`IF(${rateLimits.resetAt} < ${now}, ${freshResetAt}, ${rateLimits.resetAt})`,
      },
    });

  const [row] = await db
    .select({ count: rateLimits.count })
    .from(rateLimits)
    .where(eq(rateLimits.rlKey, key))
    .limit(1);

  // Opportunistic cleanup of long-expired buckets; cheap enough to run on a
  // small fraction of calls instead of needing a cron job.
  if (Math.random() < 0.01) {
    const stale = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    db.delete(rateLimits).where(lt(rateLimits.resetAt, stale)).catch(() => {});
  }

  if (!row) return true;
  return row.count <= limit;
}

export function getClientIp(request: Request): string {
  // X-Forwarded-For is a comma-separated hop chain: "<client-claimed>, <proxy1-observed>, ...".
  // Anything but the last entry is attacker-controllable — the client can send
  // whatever it wants as the first value. The last entry is whatever our
  // nearest (trusted) reverse proxy actually saw on its socket, so that's the
  // only value worth trusting here. This assumes exactly one trusted proxy
  // hop in front of the app (true for typical shared-hosting/Passenger setups);
  // if you ever add a CDN or extra hop in front of that, this needs to peel
  // off more than one entry from the end.
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const hops = forwardedFor.split(",").map((h) => h.trim()).filter(Boolean);
    if (hops.length > 0) return hops[hops.length - 1];
  }
  return request.headers.get("x-real-ip") || "unknown";
}
