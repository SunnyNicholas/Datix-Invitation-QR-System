import { NextResponse } from "next/server";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";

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
    const invitationId = Number(id);

    // Fetch existing invitation attributes first to ensure existence and handle logging metadata fields
    const checkExisting = await db
      .select()
      .from(invitations)
      .where(eq(invitations.id, invitationId))
      .limit(1);

    if (checkExisting.length === 0) {
      return NextResponse.json(
        { error: "Invitation not found" },
        { status: 404 },
      );
    }

    const updatePayload = {
      status: "REVOKED" as const,
      updatedAt: new Date(),
    };

    // Execute update statement safely without .returning()
    await db
      .update(invitations)
      .set(updatePayload)
      .where(eq(invitations.id, invitationId));

    // Construct local updated element model instance representation wrapper
    const updatedInvitation = {
      ...checkExisting[0],
      ...updatePayload,
    };

    await logAuditAction(
      session.userId,
      "REVOKE_INVITATION",
      "invitations",
      invitationId,
      {
        invitationNumber: updatedInvitation.invitationNumber,
      },
    );

    return NextResponse.json({ success: true, invitation: updatedInvitation });
  } catch (error) {
    console.error("Revoke invitation error:", error);
    return NextResponse.json(
      { error: "Failed to revoke invitation" },
      { status: 500 },
    );
  }
}
