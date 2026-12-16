import { NextResponse } from "next/server";
import { getSession, logAuditAction } from "@/lib/auth";
import { sendInvitationToGuest, type Channel } from "@/lib/messaging/send";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "CHECK_IN_STAFF")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const guestId = Number(id);
    const body = await request.json().catch(() => ({}));
    const channels: Channel[] =
      Array.isArray(body.channels) && body.channels.length > 0 ? body.channels : ["whatsapp", "sms"];

    const results = await sendInvitationToGuest(guestId, channels);

    await logAuditAction(session.userId, "SEND_INVITATION", "guests", guestId, {
      channels,
      results,
    });

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error("Send invitation error:", error);
    return NextResponse.json({ error: "Failed to send invitation" }, { status: 500 });
  }
}
