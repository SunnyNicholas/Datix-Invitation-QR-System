import { NextResponse } from "next/server";
import { getSession, logAuditAction } from "@/lib/auth";
import { sendContributionReminder } from "@/lib/messaging/send";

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
    const contributionId = Number(id);

    const results = await sendContributionReminder(contributionId);

    await logAuditAction(session.userId, "SEND_CONTRIBUTION_REMINDER", "contributions", contributionId, {
      results,
    });

    return NextResponse.json({ success: true, results });
  } catch (error) {
    console.error("Send contribution reminder error:", error);
    return NextResponse.json({ error: "Failed to send reminder" }, { status: 500 });
  }
}
