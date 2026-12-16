import { NextResponse } from "next/server";
import { db } from "@/db";
import { guests } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { resolveEventId } from "@/lib/event-context";
import { sendInvitationToGuest, type Channel } from "@/lib/messaging/send";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "CHECK_IN_STAFF")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { guestIds, channels: requestedChannels } = body;
    const channels: Channel[] =
      Array.isArray(requestedChannels) && requestedChannels.length > 0
        ? requestedChannels
        : ["whatsapp", "sms"];

    const eventId = await resolveEventId(body.eventId);

    let targetIds: number[];
    if (Array.isArray(guestIds) && guestIds.length > 0) {
      targetIds = guestIds.map(Number);
    } else {
      const rows = await db.select({ id: guests.id }).from(guests).where(eq(guests.eventId, eventId));
      targetIds = rows.map((r) => r.id);
    }

    let sent = 0;
    let failed = 0;
    for (const guestId of targetIds) {
      const results = await sendInvitationToGuest(guestId, channels);
      if (results.some((r) => r.status === "SENT")) sent++;
      else failed++;
    }

    await logAuditAction(session.userId, "BULK_SEND_INVITATIONS", "guests", undefined, {
      eventId,
      total: targetIds.length,
      sent,
      failed,
      channels,
    });

    return NextResponse.json({ success: true, total: targetIds.length, sent, failed });
  } catch (error) {
    console.error("Bulk send invitations error:", error);
    return NextResponse.json({ error: "Failed to send invitations" }, { status: 500 });
  }
}
