import { NextResponse } from "next/server";
import { db } from "@/db";
import { events } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const eventId = Number(id);

    const [event] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    return NextResponse.json({ event });
  } catch (error) {
    console.error("Fetch event error:", error);
    return NextResponse.json({ error: "Failed to fetch event" }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const eventId = Number(id);
    const body = await request.json();
    const {
      name,
      honoree,
      date,
      time,
      venue,
      dressCode,
      contact1,
      contact2,
      eventDateValue,
      reminderDaysBefore,
    } = body;

    if (!name || !honoree || !date || !time || !venue) {
      return NextResponse.json({ error: "Required fields missing" }, { status: 400 });
    }

    const [existing] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const updatePayload = {
      name: String(name).trim(),
      honoree: String(honoree).trim(),
      date: String(date).trim(),
      time: String(time).trim(),
      venue: String(venue).trim(),
      dressCode: dressCode ? String(dressCode).trim() : existing.dressCode,
      contact1: contact1 !== undefined ? String(contact1).trim() : existing.contact1,
      contact2: contact2 !== undefined ? String(contact2).trim() : existing.contact2,
      eventDateValue: eventDateValue !== undefined ? (eventDateValue || null) : existing.eventDateValue,
      reminderDaysBefore:
        reminderDaysBefore !== undefined ? Number(reminderDaysBefore) : existing.reminderDaysBefore,
      updatedAt: new Date(),
    };

    await db.update(events).set(updatePayload).where(eq(events.id, eventId));

    await logAuditAction(session.userId, "UPDATE_EVENT_SETTINGS", "events", eventId, body);

    return NextResponse.json({ success: true, event: { ...existing, ...updatePayload } });
  } catch (error) {
    console.error("Update event error:", error);
    return NextResponse.json({ error: "Failed to update event" }, { status: 500 });
  }
}
