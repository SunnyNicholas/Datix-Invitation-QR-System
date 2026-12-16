import { NextResponse } from "next/server";
import { db } from "@/db";
import { invitationTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const templateId = Number(id);

    const [tpl] = await db
      .select()
      .from(invitationTemplates)
      .where(eq(invitationTemplates.id, templateId))
      .limit(1);

    if (!tpl) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 },
      );
    }

    // Atomically reset all parallel records for the active event ID scope
    await db
      .update(invitationTemplates)
      .set({ isActive: false })
      .where(eq(invitationTemplates.eventId, tpl.eventId));

    const updatedTime = new Date();

    // Toggle target state parameter flags
    await db
      .update(invitationTemplates)
      .set({ isActive: true, updatedAt: updatedTime })
      .where(eq(invitationTemplates.id, templateId));

    await logAuditAction(
      session.userId,
      "ACTIVATE_TEMPLATE",
      "invitation_templates",
      templateId,
      {
        templateName: tpl.name,
      },
    );

    return NextResponse.json({
      success: true,
      template: { ...tpl, isActive: true, updatedAt: updatedTime },
    });
  } catch (error) {
    console.error("Activate template error:", error);
    return NextResponse.json(
      { error: "Failed to activate template" },
      { status: 500 },
    );
  }
}
