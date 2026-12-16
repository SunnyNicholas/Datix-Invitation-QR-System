import { NextResponse } from "next/server";
import { db } from "@/db";
import { invitations, guests, events, invitationTemplates } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { seedDatabase } from "@/lib/seed";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ number: string }> },
) {
  try {
    // Invitation numbers are short sequential strings (MARY-2026-0001, 0002, ...),
    // and this response includes the guest's check-in QR token — so on top of the
    // short burst cap, a tighter hourly cap slows down someone enumerating the
    // whole guest list one number at a time.
    const ip = getClientIp(request);
    const [underBurstLimit, underHourlyLimit] = await Promise.all([
      checkRateLimit(`public-invitation:${ip}`, 12, 60 * 1000),
      checkRateLimit(`public-invitation-hourly:${ip}`, 40, 60 * 60 * 1000),
    ]);
    if (!underBurstLimit || !underHourlyLimit) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        { status: 429 },
      );
    }

    await seedDatabase();
    const { number } = await params;
    const cleanNumber = number.trim();

    // Query by invitation number or tokenRaw
    const records = await db
      .select({
        invitationNumber: invitations.invitationNumber,
        invitationType: invitations.invitationType,
        seats: invitations.seats,
        tokenRaw: invitations.tokenRaw,
        status: invitations.status,
        customFields: invitations.customFields,
        guestName: guests.name,
        category: guests.category,
        phone: guests.phone,
        eventName: events.name,
        honoree: events.honoree,
        eventDate: events.date,
        eventTime: events.time,
        venue: events.venue,
        dressCode: events.dressCode,
        contact1: events.contact1,
        contact2: events.contact2,
        templateJson: invitationTemplates.canvasJson,
        templateBackground: invitationTemplates.backgroundPath,
      })
      .from(invitations)
      .innerJoin(guests, eq(invitations.guestId, guests.id))
      .innerJoin(events, eq(invitations.eventId, events.id))
      .leftJoin(
        invitationTemplates,
        eq(invitations.templateId, invitationTemplates.id),
      )
      .where(
        or(
          eq(invitations.invitationNumber, cleanNumber),
          eq(invitations.tokenRaw, cleanNumber),
        ),
      )
      .limit(1);

    if (records.length === 0) {
      return NextResponse.json(
        { error: "Invitation not found" },
        { status: 404 },
      );
    }

    const item = records[0];

    return NextResponse.json({
      invitation: {
        invitationNumber: item.invitationNumber,
        invitationType: item.invitationType,
        seats: item.seats,
        status: item.status,
        tokenRaw: item.tokenRaw,
        guestName: item.guestName,
        category: item.category,
        customFields: item.customFields ? JSON.parse(item.customFields) : {},
        event: {
          name: item.eventName,
          honoree: item.honoree,
          date: item.eventDate,
          time: item.eventTime,
          venue: item.venue,
          dressCode: item.dressCode,
          contact1: item.contact1,
          contact2: item.contact2,
        },
        template: {
          canvasJson: item.templateJson ? JSON.parse(item.templateJson) : null,
          backgroundPath: item.templateBackground || null,
        },
      },
    });
  } catch (error) {
    console.error("Public invitation error:", error);
    return NextResponse.json(
      { error: "Failed to load invitation" },
      { status: 500 },
    );
  }
}
