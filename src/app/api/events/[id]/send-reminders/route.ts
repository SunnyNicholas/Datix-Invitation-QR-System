import { NextResponse } from "next/server";
import { getSession, logAuditAction } from "@/lib/auth";
import { sendRemindersForEvent } from "@/lib/messaging/send";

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
    const body = await request.json().catch(() => ({}));

    const result = await sendRemindersForEvent(eventId, { force: Boolean(body.force) });

    await logAuditAction(session.userId, "SEND_EVENT_REMINDERS", "events", eventId, result);

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("Send event reminders error:", error);
    return NextResponse.json({ error: "Failed to send reminders" }, { status: 500 });
  }
}
