import { NextResponse } from "next/server";
import { db } from "@/db";
import { invitations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { generateSecureToken } from "@/lib/invitation-generator";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const invitationId = Number(id);

    // Fetch existing invitation attributes first to verify existence and reconstruct for payload response
    const checkExisting = await db
      .select()
      .from(invitations)
      .where(eq(invitations.id, invitationId))
      .limit(1);

    if (checkExisting.length === 0) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    }

    const { tokenRaw, tokenHash } = generateSecureToken();
    const updatePayload = {
      tokenRaw,
      tokenHash,
      status: "VALID" as const, // Reset status to VALID on QR regeneration if revoked/expired
      updatedAt: new Date(),
    };

    // Execute update statement safely without .returning()
    await db
      .update(invitations)
      .set(updatePayload)
      .where(eq(invitations.id, invitationId));

    // Reconstruct updated instance local representation map
    const updatedInvitation = {
      ...checkExisting[0],
      ...updatePayload,
    };

    await logAuditAction(session.userId, "REGENERATE_QR_TOKEN", "invitations", invitationId, {
      invitationNumber: updatedInvitation.invitationNumber,
    });

    return NextResponse.json({ success: true, invitation: updatedInvitation });
  } catch (error) {
    console.error("Regenerate QR error:", error);
    return NextResponse.json({ error: "Failed to regenerate QR token" }, { status: 500 });
  }
}
