import { NextResponse } from "next/server";
import { db } from "@/db";
import { events, guests, checkIns, invitations, entrances } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { seedDatabase } from "@/lib/seed";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await seedDatabase();

    const eventList = await db.select().from(events).orderBy(desc(events.createdAt));

    const guestCounts = await db
      .select({ eventId: guests.eventId, count: sql<number>`count(*)` })
      .from(guests)
      .groupBy(guests.eventId);

    const checkInCounts = await db
      .select({ eventId: invitations.eventId, count: sql<number>`count(*)` })
      .from(checkIns)
      .innerJoin(invitations, eq(checkIns.invitationId, invitations.id))
      .groupBy(invitations.eventId);

    const guestCountMap = new Map(guestCounts.map((g) => [g.eventId, Number(g.count)]));
    const checkInCountMap = new Map(checkInCounts.map((c) => [c.eventId, Number(c.count)]));

    const enriched = eventList.map((e) => ({
      ...e,
      guestCount: guestCountMap.get(e.id) || 0,
      checkedInCount: checkInCountMap.get(e.id) || 0,
    }));

    return NextResponse.json({ events: enriched });
  } catch (error) {
    console.error("Fetch events error:", error);
    return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, honoree, date, time, venue, dressCode, contact1, contact2 } = body;

    if (!name || !honoree || !date || !time || !venue) {
      return NextResponse.json({ error: "Required fields missing" }, { status: 400 });
    }

    const insertPayload = {
      name: String(name).trim(),
      honoree: String(honoree).trim(),
      date: String(date).trim(),
      time: String(time).trim(),
      venue: String(venue).trim(),
      dressCode: dressCode ? String(dressCode).trim() : "Formal",
      contact1: contact1 ? String(contact1).trim() : "",
      contact2: contact2 ? String(contact2).trim() : "",
      status: "ACTIVE" as const,
    };

    const [insertResult] = await db.insert(events).values(insertPayload);
    const newEventId = insertResult.insertId;

    // New events get a default entrance so check-in staff have something to select immediately.
    await db.insert(entrances).values({
      eventId: newEventId,
      name: "Main Entrance",
      location: null,
      status: "ACTIVE",
    });

    await logAuditAction(session.userId, "CREATE_EVENT", "events", newEventId, {
      name: insertPayload.name,
    });

    return NextResponse.json({
      success: true,
      event: { id: newEventId, ...insertPayload },
    });
  } catch (error) {
    console.error("Create event error:", error);
    return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
  }
}
