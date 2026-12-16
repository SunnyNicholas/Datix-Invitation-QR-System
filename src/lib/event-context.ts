import { db } from "@/db";
import { events } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

/**
 * Resolves which event a request should operate on.
 * - If an explicit eventId is given (query param / body field), use it.
 * - Otherwise fall back to the most recently created ACTIVE event.
 * - Otherwise fall back to the most recently created event of any status.
 * This keeps every existing caller that doesn't know about multi-event
 * support working exactly as before (operating on "the" active event),
 * while letting event-aware callers target any specific event, including
 * past (COMPLETED/ARCHIVED) ones.
 */
export async function resolveEventId(
  explicitId?: string | number | null,
): Promise<number> {
  if (explicitId !== undefined && explicitId !== null && explicitId !== "") {
    const n = Number(explicitId);
    if (!Number.isNaN(n) && n > 0) return n;
  }

  const active = await db
    .select({ id: events.id })
    .from(events)
    .where(eq(events.status, "ACTIVE"))
    .orderBy(desc(events.createdAt))
    .limit(1);
  if (active[0]) return active[0].id;

  const any = await db
    .select({ id: events.id })
    .from(events)
    .orderBy(desc(events.createdAt))
    .limit(1);

  return any[0]?.id || 1;
}
