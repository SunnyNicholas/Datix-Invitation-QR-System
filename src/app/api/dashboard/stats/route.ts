import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  guests,
  invitations,
  checkIns,
  events,
  users,
  entrances,
} from "@/db/schema";
import { eq, sql, desc, and } from "drizzle-orm";
import { getSession } from "@/lib/auth";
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
    const activeEvents = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    const activeEvent = activeEvents[0] || null;

    // Fetch all guests and invitations
    const allRecords = await db
      .select({
        guestId: guests.id,
        guestName: guests.name,
        category: guests.category,
        invitationId: invitations.id,
        invitationNumber: invitations.invitationNumber,
        invitationType: invitations.invitationType,
        seats: invitations.seats,
        invitationStatus: invitations.status,
        checkInId: checkIns.id,
        checkedInAt: checkIns.checkedInAt,
        staffName: users.name,
        entranceName: entrances.name,
      })
      .from(guests)
      .innerJoin(invitations, eq(guests.id, invitations.guestId))
      .leftJoin(checkIns, eq(invitations.id, checkIns.invitationId))
      .leftJoin(users, eq(checkIns.staffId, users.id))
      .leftJoin(entrances, eq(checkIns.entranceId, entrances.id))
      .where(eq(guests.eventId, eventId));

    let totalInvitations = allRecords.length;
    let totalGuests = allRecords.length; // 1 guest per record
    let totalSeats = 0;
    let checkedInGuests = 0;
    let checkedInSeats = 0;
    let revokedInvitations = 0;

    const categoryStats: Record<
      string,
      {
        total: number;
        checkedIn: number;
        seats: number;
        checkedInSeats: number;
      }
    > = {};
    const typeStats: Record<string, { count: number; checkedIn: number }> = {};
    const hourlyCheckIns: Record<string, number> = {};

    for (const r of allRecords) {
      const seats = r.seats || 1;
      totalSeats += seats;

      if (r.invitationStatus === "REVOKED") {
        revokedInvitations++;
      }

      // Category breakdown
      const cat = r.category || "Guest";
      if (!categoryStats[cat]) {
        categoryStats[cat] = {
          total: 0,
          checkedIn: 0,
          seats: 0,
          checkedInSeats: 0,
        };
      }
      categoryStats[cat].total += 1;
      categoryStats[cat].seats += seats;

      // Type breakdown
      const type = r.invitationType || "Single";
      if (!typeStats[type]) {
        typeStats[type] = { count: 0, checkedIn: 0 };
      }
      typeStats[type].count += 1;

      // Check-in tracking
      if (r.checkInId && r.checkedInAt) {
        checkedInGuests += 1;
        checkedInSeats += seats;
        categoryStats[cat].checkedIn += 1;
        categoryStats[cat].checkedInSeats += seats;
        typeStats[type].checkedIn += 1;

        // Hourly tracking
        const dateObj = new Date(r.checkedInAt);
        const hourKey = `${String(dateObj.getHours()).padStart(2, "0")}:00`;
        hourlyCheckIns[hourKey] = (hourlyCheckIns[hourKey] || 0) + 1;
      }
    }

    const remainingGuests = Math.max(
      0,
      totalGuests - checkedInGuests - revokedInvitations,
    );
    const remainingSeats = Math.max(0, totalSeats - checkedInSeats);
    const attendancePercentage =
      totalSeats > 0
        ? Number(((checkedInSeats / totalSeats) * 100).toFixed(1))
        : 0;

    // Fetch 10 most recent check-ins
    const recentCheckIns = await db
      .select({
        checkInId: checkIns.id,
        checkedInAt: checkIns.checkedInAt,
        guestName: guests.name,
        category: guests.category,
        seats: invitations.seats,
        invitationNumber: invitations.invitationNumber,
        entranceName: entrances.name,
        staffName: users.name,
      })
      .from(checkIns)
      .innerJoin(invitations, eq(checkIns.invitationId, invitations.id))
      .innerJoin(guests, eq(invitations.guestId, guests.id))
      .leftJoin(entrances, eq(checkIns.entranceId, entrances.id))
      .leftJoin(users, eq(checkIns.staffId, users.id))
      .where(eq(invitations.eventId, eventId))
      .orderBy(desc(checkIns.checkedInAt))
      .limit(10);

    return NextResponse.json({
      event: activeEvent,
      stats: {
        totalInvitations,
        totalGuests,
        totalSeats,
        checkedInGuests,
        checkedInSeats,
        remainingGuests,
        remainingSeats,
        revokedInvitations,
        attendancePercentage,
      },
      categoryStats,
      typeStats,
      hourlyCheckIns,
      recentCheckIns,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard statistics" },
      { status: 500 },
    );
  }
}
