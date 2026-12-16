import { NextResponse } from "next/server";
import { db } from "@/db";
import { contributions, guests } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { resolveEventId } from "@/lib/event-context";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const eventId = await resolveEventId(searchParams.get("eventId"));

    const rows = await db
      .select({
        id: contributions.id,
        eventId: contributions.eventId,
        guestId: contributions.guestId,
        guestName: guests.name,
        guestPhone: guests.phone,
        amountPledged: contributions.amountPledged,
        amountPaid: contributions.amountPaid,
        currency: contributions.currency,
        dueDate: contributions.dueDate,
        notes: contributions.notes,
        status: contributions.status,
        createdAt: contributions.createdAt,
        updatedAt: contributions.updatedAt,
      })
      .from(contributions)
      .innerJoin(guests, eq(contributions.guestId, guests.id))
      .where(eq(contributions.eventId, eventId))
      .orderBy(desc(contributions.createdAt));

    const totals = rows.reduce(
      (acc, r) => {
        acc.totalPledged += r.amountPledged;
        acc.totalPaid += r.amountPaid;
        return acc;
      },
      { totalPledged: 0, totalPaid: 0 },
    );

    return NextResponse.json({ contributions: rows, totals });
  } catch (error) {
    console.error("Fetch contributions error:", error);
    return NextResponse.json({ error: "Failed to fetch contributions" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "CHECK_IN_STAFF")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { guestId, amountPledged, currency, dueDate, notes } = body;

    if (!guestId || !amountPledged || Number(amountPledged) <= 0) {
      return NextResponse.json(
        { error: "Guest and a positive pledged amount are required" },
        { status: 400 },
      );
    }

    const [guest] = await db.select().from(guests).where(eq(guests.id, Number(guestId))).limit(1);
    if (!guest) {
      return NextResponse.json({ error: "Guest not found" }, { status: 404 });
    }

    const insertPayload = {
      eventId: guest.eventId,
      guestId: guest.id,
      amountPledged: Number(amountPledged),
      amountPaid: 0,
      currency: currency ? String(currency).trim() : "TZS",
      dueDate: dueDate || null,
      notes: notes || null,
      status: "PLEDGED" as const,
    };

    const [insertResult] = await db.insert(contributions).values(insertPayload);
    const newId = insertResult.insertId;

    await logAuditAction(session.userId, "CREATE_CONTRIBUTION", "contributions", newId, {
      guestName: guest.name,
      amountPledged: insertPayload.amountPledged,
    });

    return NextResponse.json({ success: true, contribution: { id: newId, ...insertPayload } });
  } catch (error) {
    console.error("Create contribution error:", error);
    return NextResponse.json({ error: "Failed to create contribution" }, { status: 500 });
  }
}
