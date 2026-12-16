import { NextResponse } from "next/server";
import { db } from "@/db";
import { events } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sendRemindersForEvent } from "@/lib/messaging/send";

function daysUntil(dateValue: string): number {
  const target = new Date(dateValue + "T00:00:00Z");
  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  return Math.round((target.getTime() - todayUtc.getTime()) / (24 * 60 * 60 * 1000));
}

/**
 * Alternative to the in-process hourly scheduler (src/lib/reminder-scheduler.ts)
 * for deployments where an external scheduler (system cron, a platform's Cron
 * Jobs feature, GitHub Actions schedule, etc.) is preferred over a long-running
 * Node process ticking its own interval. Protect with CRON_SECRET and point
 * your scheduler at this URL with header: Authorization: Bearer <CRON_SECRET>.
 *
 * GET is handled too because Vercel's Cron Jobs feature always issues a GET,
 * and automatically sends `Authorization: Bearer <value>` using this same
 * CRON_SECRET env var by convention — so a Vercel Cron entry needs no extra
 * header configuration, just the env var set.
 */
async function runCronSweep(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 501 });
  }

  const authHeader = request.headers.get("authorization") || "";
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const activeEvents = await db.select().from(events).where(eq(events.status, "ACTIVE"));
    const results: Array<{ eventId: number; sent: number; skipped: number; attempted: number }> = [];

    for (const event of activeEvents) {
      if (!event.eventDateValue) continue;
      const remaining = daysUntil(event.eventDateValue);
      if (remaining < 0 || remaining > event.reminderDaysBefore) continue;

      const result = await sendRemindersForEvent(event.id);
      results.push({ eventId: event.id, ...result });
    }

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error("Cron reminders error:", error);
    return NextResponse.json({ error: "Failed to run reminder sweep" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return runCronSweep(request);
}

export async function POST(request: Request) {
  return runCronSweep(request);
}
