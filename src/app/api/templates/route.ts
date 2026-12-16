import { NextResponse } from "next/server";
import { db } from "@/db";
import { invitationTemplates } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { seedDatabase } from "@/lib/seed";
import { resolveEventId } from "@/lib/event-context";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await seedDatabase();
    const { searchParams } = new URL(request.url);
    const eventId = await resolveEventId(searchParams.get("eventId"));

    const templates = await db
      .select()
      .from(invitationTemplates)
      .where(eq(invitationTemplates.eventId, eventId))
      .orderBy(desc(invitationTemplates.updatedAt));

    return NextResponse.json({ templates });
  } catch (error) {
    console.error("Fetch templates error:", error);
    return NextResponse.json(
      { error: "Failed to fetch templates" },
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
    const {
      eventId: requestedEventId,
      name,
      description,
      backgroundPath,
      width,
      height,
      orientation,
      canvasJson,
      isActive,
    } = body;

    if (!name || !canvasJson) {
      return NextResponse.json(
        { error: "Template name and canvas JSON are required" },
        { status: 400 },
      );
    }

    const eventId = await resolveEventId(requestedEventId);

    if (isActive) {
      await db
        .update(invitationTemplates)
        .set({ isActive: false })
        .where(eq(invitationTemplates.eventId, eventId));
    }

    let finalCanvasJson =
      typeof canvasJson === "string" ? canvasJson : JSON.stringify(canvasJson);

    const insertPayload = {
      eventId,
      name: name.trim(),
      description: description || null,
      backgroundPath: backgroundPath || null,
      width: width ? Number(width) : 1080,
      height: height ? Number(height) : 1350,
      orientation: orientation || "PORTRAIT",
      canvasJson: finalCanvasJson,
      isActive: Boolean(isActive),
      createdBy: session.userId,
    };

    const [insertResult] = await db
      .insert(invitationTemplates)
      .values(insertPayload);
    const newTemplateId = insertResult.insertId;

    await logAuditAction(
      session.userId,
      "CREATE_TEMPLATE",
      "invitation_templates",
      newTemplateId,
      {
        templateName: insertPayload.name,
      },
    );

    return NextResponse.json({
      success: true,
      template: { id: newTemplateId, ...insertPayload },
    });
  } catch (error) {
    console.error("Create template error:", error);
    return NextResponse.json(
      { error: "Failed to create template" },
      { status: 500 },
    );
  }
}
