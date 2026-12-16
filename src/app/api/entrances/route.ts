import { NextResponse } from "next/server";
import { db } from "@/db";
import { entrances } from "@/db/schema";
import { eq } from "drizzle-orm";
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
    const list = await db.select().from(entrances).where(eq(entrances.eventId, eventId));
    return NextResponse.json({ entrances: list });
  } catch (error) {
    console.error("Fetch entrances error:", error);
    return NextResponse.json(
      { error: "Failed to fetch entrances" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, location, status, eventId: requestedEventId } = body;

    if (!name) {
      return NextResponse.json(
        { error: "Entrance name is required" },
        { status: 400 },
      );
    }

    const eventId = await resolveEventId(requestedEventId);

    const insertPayload = {
      eventId,
      name: name.trim(),
      location: location ? location.trim() : null,
      status: status || "ACTIVE",
    };

    // Execute insert statement without .returning()
    const [insertResult] = await db.insert(entrances).values(insertPayload);

    const newEntranceId = insertResult.insertId;
    const newEntrance = {
      id: newEntranceId,
      ...insertPayload,
    };

    await logAuditAction(
      session.userId,
      "CREATE_ENTRANCE",
      "entrances",
      newEntranceId,
      {
        name: newEntrance.name,
      },
    );

    return NextResponse.json({ success: true, entrance: newEntrance });
  } catch (error) {
    console.error("Create entrance error:", error);
    return NextResponse.json(
      { error: "Failed to create entrance" },
      { status: 500 },
    );
  }
}
