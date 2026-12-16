import { NextResponse } from "next/server";
import { db } from "@/db";
import { events } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";

const VALID_STATUSES = ["ACTIVE", "COMPLETED", "ARCHIVED"] as const;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const eventId = Number(id);
    const body = await request.json();
    const { status } = body;

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: `Status must be one of: ${VALID_STATUSES.join(", ")}` },
        { status: 400 },
      );
    }

    const [existing] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    await db
      .update(events)
      .set({ status, updatedAt: new Date() })
      .where(eq(events.id, eventId));

    await logAuditAction(session.userId, "UPDATE_EVENT_STATUS", "events", eventId, {
      from: existing.status,
      to: status,
    });

    return NextResponse.json({ success: true, event: { ...existing, status } });
  } catch (error) {
    console.error("Update event status error:", error);
    return NextResponse.json({ error: "Failed to update event status" }, { status: 500 });
  }
}
