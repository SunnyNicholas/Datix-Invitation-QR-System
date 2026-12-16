import { NextResponse } from "next/server";
import { db } from "@/db";
import { guests, invitations, checkIns } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { getDefaultSeatsForType } from "@/lib/invitation-generator";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const guestId = Number(id);

    const guestRecords = await db
      .select({
        guest: guests,
        invitation: invitations,
        checkIn: checkIns,
      })
      .from(guests)
      .leftJoin(invitations, eq(guests.id, invitations.guestId))
      .leftJoin(checkIns, eq(invitations.id, checkIns.invitationId))
      .where(eq(guests.id, guestId))
      .limit(1);

    if (guestRecords.length === 0) {
      return NextResponse.json({ error: "Guest not found" }, { status: 404 });
    }

    return NextResponse.json({ data: guestRecords[0] });
  } catch (error) {
    console.error("Get guest error:", error);
    return NextResponse.json(
      { error: "Failed to fetch guest details" },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (
    !session ||
    (session.role !== "ADMIN" && session.role !== "CHECK_IN_STAFF")
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const guestId = Number(id);

    const body = await request.json();
    const {
      name,
      phone,
      email,
      category,
      invitationType,
      seats,
      notes,
      customFields,
    } = body;

    // Verify guest existence first since MySQL update handles won't throw on missing records
    const checkExisting = await db
      .select()
      .from(guests)
      .where(eq(guests.id, guestId))
      .limit(1);
    if (checkExisting.length === 0) {
      return NextResponse.json({ error: "Guest not found" }, { status: 404 });
    }

    const updatePayload = {
      name: name ? name.trim() : undefined,
      phone: phone ? phone.trim() : null,
      email: email ? email.trim() : null,
      category: category || undefined,
      notes: notes !== undefined ? notes : undefined,
      updatedAt: new Date(),
    };

    // Execute update statement safely without .returning()
    await db.update(guests).set(updatePayload).where(eq(guests.id, guestId));

    // Reconstruct the updated model representation locally
    const updatedGuest = {
      ...checkExisting[0],
      ...updatePayload,
      id: guestId,
    };

    // Update associated invitation
    const invType = invitationType || "Single";
    const finalSeats = seats ? Number(seats) : getDefaultSeatsForType(invType);

    await db
      .update(invitations)
      .set({
        invitationType: invType,
        seats: finalSeats,
        customFields: customFields ? JSON.stringify(customFields) : undefined,
        updatedAt: new Date(),
      })
      .where(eq(invitations.guestId, guestId));

    await logAuditAction(
      session.userId,
      "UPDATE_GUEST",
      "guests",
      guestId,
      body,
    );

    return NextResponse.json({ success: true, guest: updatedGuest });
  } catch (error) {
    console.error("Update guest error:", error);
    return NextResponse.json(
      { error: "Failed to update guest" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const guestId = Number(id);

    // Find associated invitations to delete check-ins first
    const invList = await db
      .select()
      .from(invitations)
      .where(eq(invitations.guestId, guestId));

    for (const inv of invList) {
      await db.delete(checkIns).where(eq(checkIns.invitationId, inv.id));
    }

    await db.delete(invitations).where(eq(invitations.guestId, guestId));
    await db.delete(guests).where(eq(guests.id, guestId));

    await logAuditAction(session.userId, "DELETE_GUEST", "guests", guestId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete guest error:", error);
    return NextResponse.json(
      { error: "Failed to delete guest" },
      { status: 500 },
    );
  }
}
