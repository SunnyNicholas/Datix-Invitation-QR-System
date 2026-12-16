import { db } from "@/db";
import { events } from "@/db/schema";
import { eq } from "drizzle-orm";
import { sendRemindersForEvent } from "./messaging/send";

const CHECK_INTERVAL_MS = 60 * 60 * 1000; // hourly

function daysUntil(dateValue: string): number {
  const target = new Date(dateValue + "T00:00:00Z");
  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  return Math.round((target.getTime() - todayUtc.getTime()) / (24 * 60 * 60 * 1000));
}

async function runReminderSweep() {
  try {
    const activeEvents = await db.select().from(events).where(eq(events.status, "ACTIVE"));

    for (const event of activeEvents) {
      if (!event.eventDateValue) continue; // no structured date set, skip scheduling for this event

      const remaining = daysUntil(event.eventDateValue);
      if (remaining < 0 || remaining > event.reminderDaysBefore) continue;

      const result = await sendRemindersForEvent(event.id);
      if (result.sent > 0) {
        console.log(
          `[reminder-scheduler] Event "${event.name}" (#${event.id}): sent ${result.sent}, skipped ${result.skipped} of ${result.attempted}`,
        );
      }
    }
  } catch (err) {
    console.error("[reminder-scheduler] sweep failed:", err);
  }
}

let started = false;

/**
 * Idempotent: safe to call multiple times, only the first call schedules anything.
 *
 * Skipped on Vercel: serverless functions get frozen between requests, so a
 * setInterval here has no guarantee of ever firing again after the request
 * that started it completes. On Vercel, use the Cron Jobs feature (see
 * vercel.json) hitting /api/cron/reminders instead — this function is only
 * for long-running Node hosts (a VPS, Railway, Render, etc.).
 */
export function startReminderScheduler() {
  if (started || process.env.VERCEL) return;
  started = true;

  runReminderSweep();
  setInterval(runReminderSweep, CHECK_INTERVAL_MS);
}
