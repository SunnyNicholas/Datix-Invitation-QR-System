import { NextResponse } from "next/server";
import { db } from "@/db";
import { invitationTemplates } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const templateId = Number(id);

    const templates = await db
      .select()
      .from(invitationTemplates)
      .where(eq(invitationTemplates.id, templateId))
      .limit(1);

    if (templates.length === 0) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ template: templates[0] });
  } catch (error) {
    console.error("Fetch template error:", error);
    return NextResponse.json(
      { error: "Failed to fetch template" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request, { params }: RouteParams) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const templateId = Number(id);
    const body = await request.json();
    const {
      name,
      description,
      backgroundPath,
      width,
      height,
      orientation,
      canvasJson,
      isActive,
    } = body;

    const [existing] = await db
      .select()
      .from(invitationTemplates)
      .where(eq(invitationTemplates.id, templateId))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 },
      );
    }

    if (isActive) {
      await db
        .update(invitationTemplates)
        .set({ isActive: false })
        .where(eq(invitationTemplates.eventId, existing.eventId));
    }

    const updatedTime = new Date();
    const updatePayload = {
      name: name ? name.trim() : existing.name,
      description:
        description !== undefined ? description : existing.description,
      backgroundPath:
        backgroundPath !== undefined ? backgroundPath : existing.backgroundPath,
      width: width ? Number(width) : existing.width,
      height: height ? Number(height) : existing.height,
      orientation: orientation || existing.orientation,
      canvasJson: canvasJson
        ? typeof canvasJson === "string"
          ? canvasJson
          : JSON.stringify(canvasJson)
        : existing.canvasJson,
      isActive: isActive !== undefined ? Boolean(isActive) : existing.isActive,
      updatedAt: updatedTime,
    };

    await db
      .update(invitationTemplates)
      .set(updatePayload)
      .where(eq(invitationTemplates.id, templateId));

    await logAuditAction(
      session.userId,
      "UPDATE_TEMPLATE",
      "invitation_templates",
      templateId,
      {
        templateName: updatePayload.name,
      },
    );

    return NextResponse.json({
      success: true,
      template: { id: templateId, ...updatePayload },
    });
  } catch (error) {
    console.error("Update template error:", error);
    return NextResponse.json(
      { error: "Failed to update template" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const templateId = Number(id);

    // Verify template existence before performing a destructive command
    const [existing] = await db
      .select()
      .from(invitationTemplates)
      .where(eq(invitationTemplates.id, templateId))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 },
      );
    }

    // Execute standard clean MySQL deletion statement
    await db
      .delete(invitationTemplates)
      .where(eq(invitationTemplates.id, templateId));

    await logAuditAction(
      session.userId,
      "DELETE_TEMPLATE",
      "invitation_templates",
      templateId,
      {
        templateName: existing.name,
      },
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete template error:", error);
    return NextResponse.json(
      { error: "Failed to delete template" },
      { status: 500 },
    );
  }
}
