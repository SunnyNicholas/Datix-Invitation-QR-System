import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  invitations,
  guests,
  events,
  checkIns,
  users,
  entrances,
} from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!(await checkRateLimit(`validate-token:${ip}`, 60, 60 * 1000))) {
      return NextResponse.json(
        { status: "INVALID", message: "Too many requests. Please try again shortly." },
        { status: 429 },
      );
    }

    const { searchParams } = new URL(request.url);
    let token = searchParams.get("token") || "";

    if (!token) {
      return NextResponse.json(
        { status: "INVALID", message: "Missing validation token." },
        { status: 400 },
      );
    }

    // Handle full URL input if scanned directly
    if (token.includes("/validate/")) {
      token = token.split("/validate/").pop()?.split("?")[0] || token;
    } else if (token.includes("/")) {
      token = token.split("/").pop() || token;
    }

    // Find invitation by tokenRaw
    const invRecords = await db
      .select({
        invitation: invitations,
        guest: guests,
        event: events,
      })
      .from(invitations)
      .innerJoin(guests, eq(invitations.guestId, guests.id))
      .innerJoin(events, eq(invitations.eventId, events.id))
      .where(eq(invitations.tokenRaw, token.trim()))
      .limit(1);

    if (invRecords.length === 0) {
      return NextResponse.json({
        status: "INVALID",
        message: "This invitation is not recognized by the event system.",
      });
    }

    const { invitation: inv, guest: g, event: e } = invRecords[0];

    // Check Revoked or Expired
    if (inv.status === "REVOKED") {
      return NextResponse.json({
        status: "REVOKED",
        message: "This invitation has been revoked and is no longer valid.",
        guestName: g.name,
        invitationNumber: inv.invitationNumber,
      });
    }

    if (inv.status === "EXPIRED") {
      return NextResponse.json({
        status: "EXPIRED",
        message: "This invitation has expired.",
        guestName: g.name,
        invitationNumber: inv.invitationNumber,
      });
    }

    // Check if already checked in
    if (inv.status === "CHECKED_IN") {
      const existingCheckIns = await db
        .select({
          checkIn: checkIns,
          staffName: users.name,
          entranceName: entrances.name,
          updatedAt: invitations.updatedAt,
        })
        .from(checkIns)
        .leftJoin(users, eq(checkIns.staffId, users.id))
        .leftJoin(entrances, eq(checkIns.entranceId, entrances.id))
        .leftJoin(invitations, eq(checkIns.invitationId, invitations.id))
        .where(eq(checkIns.invitationId, inv.id))
        .limit(1);

      const checkInDetails = existingCheckIns[0];

      return NextResponse.json({
        status: "ALREADY_CHECKED_IN",
        message: "This guest has already checked in.",
        guestName: g.name,
        invitationNumber: inv.invitationNumber,
        invitationType: inv.invitationType,
        seats: inv.seats,
        category: g.category,
        checkedInAt: checkInDetails?.checkIn.checkedInAt || inv.updatedAt,
        entranceName: checkInDetails?.entranceName || "Main Entrance",
        staffName: checkInDetails?.staffName || "Staff Member",
      });
    }

    // Status is VALID
    return NextResponse.json({
      status: "VALID",
      message: "Valid invitation.",
      invitationId: inv.id,
      guestName: g.name,
      invitationNumber: inv.invitationNumber,
      invitationType: inv.invitationType,
      seats: inv.seats,
      category: g.category,
      phone: g.phone,
      eventName: e.name,
      eventDate: e.date,
      venue: e.venue,
    });
  } catch (error) {
    console.error("Validation error:", error);
    return NextResponse.json(
      { status: "INVALID", message: "Server error validating token." },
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
    return NextResponse.json(
      { error: "Unauthorized check-in staff account required." },
      { status: 403 },
    );
  }

  try {
    const body = await request.json();
    const { invitationId, token, entranceId } = body;

    let targetInvId = invitationId ? Number(invitationId) : null;

    if (!targetInvId && token) {
      const cleanToken = token.includes("/validate/")
        ? token.split("/validate/").pop()
        : token;
      const invList = await db
        .select()
        .from(invitations)
        .where(eq(invitations.tokenRaw, cleanToken))
        .limit(1);
      if (invList.length > 0) {
        targetInvId = invList[0].id;
      }
    }

    if (!targetInvId) {
      return NextResponse.json(
        { error: "Valid invitation ID or token required." },
        { status: 400 },
      );
    }

    // MySQL Atomic Verification: Query target state first
    const invRecords = await db
      .select()
      .from(invitations)
      .where(eq(invitations.id, targetInvId))
      .limit(1);

    const currentInv = invRecords[0];

    if (!currentInv || currentInv.status !== "VALID") {
      const existingCheckIns = await db
        .select({
          inv: invitations,
          guest: guests,
          checkIn: checkIns,
          staffName: users.name,
          entranceName: entrances.name,
        })
        .from(invitations)
        .innerJoin(guests, eq(invitations.guestId, guests.id))
        .leftJoin(checkIns, eq(invitations.id, checkIns.invitationId))
        .leftJoin(users, eq(checkIns.staffId, users.id))
        .leftJoin(entrances, eq(checkIns.entranceId, entrances.id))
        .where(eq(invitations.id, targetInvId))
        .limit(1);

      if (existingCheckIns.length > 0) {
        const item = existingCheckIns[0];
        if (item.inv.status === "REVOKED") {
          return NextResponse.json({
            status: "REVOKED",
            message: "Cannot check in. Invitation is revoked.",
            guestName: item.guest.name,
          });
        }
        return NextResponse.json({
          status: "ALREADY_CHECKED_IN",
          message: "Guest was already checked in by another staff member.",
          guestName: item.guest.name,
          seats: item.inv.seats,
          checkedInAt: item.checkIn?.checkedInAt || item.inv.updatedAt,
          entranceName: item.entranceName || "Main Entrance",
          staffName: item.staffName || "Staff Member",
        });
      }

      return NextResponse.json(
        { status: "INVALID", message: "Invitation not found or invalid." },
        { status: 400 },
      );
    }

    const updatedTime = new Date();

    // Safe Update for MySQL without .returning()
    await db
      .update(invitations)
      .set({
        status: "CHECKED_IN",
        updatedAt: updatedTime,
      })
      .where(
        and(eq(invitations.id, targetInvId), eq(invitations.status, "VALID")),
      );

    const selectedEntranceId = entranceId
      ? Number(entranceId)
      : session.entranceId || 1;

    const checkInData = {
      invitationId: targetInvId,
      staffId: session.userId,
      entranceId: selectedEntranceId,
      checkedInAt: updatedTime,
      deviceInfo: request.headers.get("user-agent") || "Mobile Staff Web App",
      ipAddress: request.headers.get("x-forwarded-for") || "127.0.0.1",
    };

    // Insert Check In record safely without .returning()
    await db.insert(checkIns).values(checkInData);

    // Get metadata for logging audit and response structure
    const guestData = await db
      .select()
      .from(guests)
      .where(eq(guests.id, currentInv.guestId))
      .limit(1);
    const entranceData = await db
      .select()
      .from(entrances)
      .where(eq(entrances.id, selectedEntranceId))
      .limit(1);

    await logAuditAction(
      session.userId,
      "CHECK_IN_GUEST",
      "invitations",
      targetInvId,
      {
        guestName: guestData[0]?.name,
        seats: currentInv.seats,
        entrance: entranceData[0]?.name,
      },
    );

    return NextResponse.json({
      status: "APPROVED",
      message: "Entry Approved!",
      guestName: guestData[0]?.name || "Guest",
      invitationNumber: currentInv.invitationNumber,
      seats: currentInv.seats,
      checkedInAt: updatedTime,
      entranceName: entranceData[0]?.name || "Main Entrance",
      staffName: session.name,
    });
  } catch (error) {
    console.error("Check-in processing error:", error);
    return NextResponse.json(
      { error: "Internal server error saving check-in record." },
      { status: 500 },
    );
  }
}
