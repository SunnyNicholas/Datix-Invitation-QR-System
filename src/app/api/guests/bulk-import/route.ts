import { NextResponse } from "next/server";
import { db } from "@/db";
import { guests, invitations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { resolveEventId } from "@/lib/event-context";
import { sendInvitationToGuest } from "@/lib/messaging/send";
import {
  getDefaultSeatsForType,
  generateUniqueInvitationNumber,
  generateSecureToken,
  getActiveTemplateForEvent,
} from "@/lib/invitation-generator";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { rows, eventId: requestedEventId, autoSend } = body; // Array of guest objects from the parsed CSV

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { error: "No records found in upload" },
        { status: 400 },
      );
    }

    const eventId = await resolveEventId(requestedEventId);
    const activeTemplate = await getActiveTemplateForEvent(eventId);

    // Build a dedupe index from guests already in this event so re-uploading
    // the same (or an overlapping) CSV doesn't create duplicate guest records.
    const existingGuestsForEvent = await db
      .select({ phone: guests.phone, name: guests.name })
      .from(guests)
      .where(eq(guests.eventId, eventId));

    const dedupeKeyFor = (name: string, phone?: string | null) => {
      const normalizedPhone = phone ? phone.replace(/\D/g, "") : "";
      return normalizedPhone
        ? `phone:${normalizedPhone}`
        : `name:${name.trim().toLowerCase()}`;
    };

    const seenKeys = new Set(
      existingGuestsForEvent.map((g) => dedupeKeyFor(g.name, g.phone)),
    );

    let createdCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;
    const createdGuestIds: number[] = [];

    for (const row of rows) {
      // 1. Flexible Column Mapping for Names
      const name =
        row.name ||
        row["Guest Name"] ||
        row["Name"] ||
        row["GUEST_NAME"] ||
        row["guest name"];

      // 2. Flexible Column Mapping for Phone Numbers
      const phone =
        row.phone ||
        row["Phone"] ||
        row["Phone Number"] ||
        row["Phone_Number"] ||
        row["PHONE_NUMBER"] ||
        row["phone number"] ||
        row["phone_number"];

      // 3. Flexible Column Mapping for Emails
      const email =
        row.email ||
        row["Email"] ||
        row["EMAIL"] ||
        row["email address"] ||
        row["Email Address"];

      // 4. Flexible Column Mapping for Categories
      const category =
        row.category ||
        row["Category"] ||
        row["CATEGORY"] ||
        row["Guest Category"] ||
        "Guest";

      // 5. Flexible Column Mapping for Invitation Types / Tiers
      const invitationType =
        row.invitationType ||
        row["Invitation Type"] ||
        row["Invitation_Type"] ||
        row["INVITATION_TYPE"] ||
        row["Type"] ||
        row["TYPE"] ||
        row["invitation type"] ||
        "Single";

      // 6. Flexible Column Mapping for Seating Capacities
      const seatsInput =
        row.seats ||
        row["Seats"] ||
        row["SEATS"] ||
        row["Number of Seats"] ||
        row["Number_of_Seats"] ||
        row["NUMBER_OF_SEATS"] ||
        row["seats count"] ||
        row["seats_count"];

      if (!name) {
        errorCount++;
        continue;
      }

      const dedupeKey = dedupeKeyFor(String(name), phone ? String(phone) : null);
      if (seenKeys.has(dedupeKey)) {
        duplicateCount++;
        continue;
      }
      seenKeys.add(dedupeKey);

      // Calculate seats based on the explicit type parameters or structural overrides
      const seatsCount = getDefaultSeatsForType(
        String(invitationType).trim(),
        seatsInput ? Number(seatsInput) : undefined,
      );

      // Create guest without PostgreSQL's .returning() block wrapper
      const [guestInsertResult] = await db.insert(guests).values({
        eventId,
        name: String(name).trim(),
        phone: phone ? String(phone).trim() : null,
        email: email ? String(email).trim() : null,
        category: String(category).trim(),
        notes: row.notes || row["Notes"] || row["NOTES"] || null,
      });

      // Safely capture the newly generated auto-increment identity pointer key from the MySQL execution header
      const newGuestId = guestInsertResult.insertId;

      // Generate invitation numbering records and cryptographically secure validation tokens
      const invitationNumber = await generateUniqueInvitationNumber(eventId);
      const { tokenRaw, tokenHash } = generateSecureToken();

      // Write dependent structural entry maps into XAMPP MySQL
      await db.insert(invitations).values({
        guestId: newGuestId,
        eventId,
        templateId: activeTemplate?.id || null,
        invitationNumber,
        invitationType: String(invitationType).trim(),
        seats: seatsCount,
        tokenRaw,
        tokenHash,
        status: "VALID",
      });

      createdCount++;
      createdGuestIds.push(newGuestId);
    }

    let sentCount = 0;
    if (autoSend !== false) {
      for (const guestId of createdGuestIds) {
        const results = await sendInvitationToGuest(guestId);
        if (results.some((r) => r.status === "SENT")) sentCount++;
      }
    }

    await logAuditAction(
      session.userId,
      "BULK_IMPORT_GUESTS",
      "guests",
      undefined,
      {
        totalRows: rows.length,
        createdCount,
        errorCount,
        sentCount,
      },
    );

    return NextResponse.json({
      success: true,
      summary: {
        total: rows.length,
        created: createdCount,
        duplicates: duplicateCount,
        errors: errorCount,
        sent: sentCount,
      },
    });
  } catch (error) {
    console.error("Bulk import error:", error);
    return NextResponse.json({ error: "Bulk import failed" }, { status: 500 });
  }
}
