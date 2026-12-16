import { NextResponse } from "next/server";
import { db } from "@/db";
import { events } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

// Public, unauthenticated: only non-sensitive display fields for the
// current active event, used by guest-facing pages (e.g. the invitation
// lookup page) that shouldn't hardcode a single event's details.
export async function GET() {
  try {
    const [event] = await db
      .select({
        name: events.name,
        honoree: events.honoree,
        date: events.date,
        time: events.time,
        venue: events.venue,
      })
      .from(events)
      .where(eq(events.status, "ACTIVE"))
      .orderBy(desc(events.createdAt))
      .limit(1);

    return NextResponse.json({ event: event || null });
  } catch (error) {
    console.error("Fetch active event error:", error);
    return NextResponse.json({ event: null });
  }
}
