import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  guests,
  invitations,
  checkIns,
  invitationTemplates,
} from "@/db/schema";
import { eq, or, ilike, and, sql, desc } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { seedDatabase } from "@/lib/seed";
import { resolveEventId } from "@/lib/event-context";
import { sendInvitationToGuest } from "@/lib/messaging/send";
import {
  getDefaultSeatsForType,
  generateUniqueInvitationNumber,
  generateSecureToken,
  getActiveTemplateForEvent,
} from "@/lib/invitation-generator";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await seedDatabase();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const invitationType = searchParams.get("invitationType") || "";
    const status = searchParams.get("status") || "";
    const checkedInFilter = searchParams.get("checkedIn") || "";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const offset = (page - 1) * limit;

    const eventId = await resolveEventId(searchParams.get("eventId"));

    // Fetch guests joined with invitations and check_ins
    const baseQuery = db
      .select({
        guestId: guests.id,
        guestName: guests.name,
        phone: guests.phone,
        email: guests.email,
        category: guests.category,
        notes: guests.notes,
        createdAt: guests.createdAt,
        invitationId: invitations.id,
        invitationNumber: invitations.invitationNumber,
        invitationType: invitations.invitationType,
        seats: invitations.seats,
        tokenRaw: invitations.tokenRaw,
        invitationStatus: invitations.status,
        customFields: invitations.customFields,
        checkInId: checkIns.id,
        checkedInAt: checkIns.checkedInAt,
      })
      .from(guests)
      .leftJoin(invitations, eq(guests.id, invitations.guestId))
      .leftJoin(checkIns, eq(invitations.id, checkIns.invitationId))
      .where(eq(guests.eventId, eventId));

    const records = await baseQuery;

    // In-memory filter for flexible regex/search matching
    let filtered = records.filter((r) => {
      if (search) {
        const q = search.toLowerCase();
        const matchName = r.guestName?.toLowerCase().includes(q);
        const matchPhone = r.phone?.toLowerCase().includes(q);
        const matchInv = r.invitationNumber?.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchInv) return false;
      }

      if (category && category !== "ALL" && r.category !== category)
        return false;
      if (
        invitationType &&
        invitationType !== "ALL" &&
        r.invitationType !== invitationType
      )
        return false;
      if (status && status !== "ALL" && r.invitationStatus !== status)
        return false;

      if (checkedInFilter === "true" && !r.checkInId) return false;
      if (checkedInFilter === "false" && r.checkInId) return false;

      return true;
    });

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    return NextResponse.json({
      guests: paginated,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Fetch guests error:", error);
    return NextResponse.json(
      { error: "Failed to fetch guests" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (
    !session ||
    (session.role !== "ADMIN" && session.role !== "CHECK_IN_STAFF")
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const {
      eventId: requestedEventId,
      name,
      phone,
      email,
      category,
      invitationType,
      seats,
      notes,
      customFields,
      autoSend,
    } = body;

    if (!name || !invitationType) {
      return NextResponse.json(
        { error: "Guest name and invitation type are required" },
        { status: 400 },
      );
    }

    const eventId = await resolveEventId(requestedEventId);

    const guestData = {
      eventId,
      name: name.trim(),
      phone: phone ? phone.trim() : null,
      email: email ? email.trim() : null,
      category: category || "Guest",
      notes: notes || null,
    };

    // Create guest without .returning()
    const [guestInsertResult] = await db.insert(guests).values(guestData);

    const newGuestId = guestInsertResult.insertId;
    const newGuest = { id: newGuestId, ...guestData };

    // Auto calculate seats
    const finalSeats = getDefaultSeatsForType(
      invitationType,
      seats ? Number(seats) : undefined,
    );

    // Auto generate invitation number, token, and active template
    const invitationNumber = await generateUniqueInvitationNumber(eventId);
    const { tokenRaw, tokenHash } = generateSecureToken();
    const activeTemplate = await getActiveTemplateForEvent(eventId);

    const invitationData = {
      guestId: newGuestId,
      eventId,
      templateId: activeTemplate?.id || null,
      invitationNumber,
      invitationType,
      seats: finalSeats,
      customFields: customFields ? JSON.stringify(customFields) : null,
      tokenRaw,
      tokenHash,
      status: "VALID",
    };

    // Create invitation record without .returning()
    const [invitationInsertResult] = await db
      .insert(invitations)
      .values(invitationData);

    const newInvitationId = invitationInsertResult.insertId;
    const newInvitation = { id: newInvitationId, ...invitationData };

    await logAuditAction(
      session.userId,
      "CREATE_GUEST_AND_INVITATION",
      "guests",
      newGuestId,
      {
        guestName: newGuest.name,
        invitationNumber,
        seats: finalSeats,
      },
    );

    let sendResults: Awaited<ReturnType<typeof sendInvitationToGuest>> | undefined;
    if (autoSend !== false) {
      sendResults = await sendInvitationToGuest(newGuestId);
    }

    return NextResponse.json({
      success: true,
      guest: newGuest,
      invitation: newInvitation,
      sendResults,
    });
  } catch (error) {
    console.error("Create guest error:", error);
    return NextResponse.json(
      { error: "Failed to create guest and invitation" },
      { status: 500 },
    );
  }
}
