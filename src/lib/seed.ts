import { db } from "@/db";
import {
  users,
  events,
  entrances,
  guests,
  invitationTemplates,
  invitations,
  auditLogs,
  checkIns,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import crypto from "crypto";

let seedPromise: Promise<void> | null = null;

// Memoized per server process: the seed check does several SELECTs, so we
// only want to pay that cost once instead of on every single API request.
export function seedDatabase(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedDatabaseInternal().catch((err) => {
      seedPromise = null; // allow retry on next call if it failed
      throw err;
    });
  }
  return seedPromise;
}

async function seedDatabaseInternal() {
  try {
    // 1. Check if event exists
    const existingEvents = await db.select().from(events).limit(1);

    let activeEventId: number;

    if (existingEvents.length === 0) {
      const [result] = await db.insert(events).values({
        name: "Sample Send-Off",
        honoree: "Jane Doe",
        date: "15/08/2026",
        time: "11:00 Jioni",
        venue: "Sample Hall - Dar es Salaam",
        dressCode: "Black & Gold",
        contact1: "Host: 0700000001",
        contact2: "Co-host: 0700000002",
        status: "ACTIVE",
      });
      activeEventId = result.insertId;
    } else {
      activeEventId = existingEvents[0].id;
    }

    // 2. Check entrances
    const existingEntrances = await db.select().from(entrances);
    let mainEntranceId = 1;
    if (existingEntrances.length === 0) {
      const [result] = await db.insert(entrances).values({
        eventId: activeEventId,
        name: "Main Entrance",
        location: "Gate A - Sample Hall",
        status: "ACTIVE",
      });
      mainEntranceId = result.insertId;

      await db.insert(entrances).values({
        eventId: activeEventId,
        name: "VIP Entrance",
        location: "Gate B - Sample Hall",
        status: "ACTIVE",
      });
    } else {
      mainEntranceId = existingEntrances[0].id;
    }

    // 3. Check users
    const existingUsers = await db.select().from(users);
    if (existingUsers.length === 0) {
      // Random one-time bootstrap passwords instead of a fixed default — a hardcoded
      // default (e.g. "admin123") would be guessable/reused across every fresh deploy.
      // Each account also has mustChangePassword=true (schema default), so these are
      // discarded the moment someone actually logs in.
      const generateBootstrapPassword = () => crypto.randomBytes(9).toString("base64url");

      const adminPassword = generateBootstrapPassword();
      const staffPassword = generateBootstrapPassword();
      const viewerPassword = generateBootstrapPassword();

      const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
      const staffPasswordHash = await bcrypt.hash(staffPassword, 10);
      const viewerPasswordHash = await bcrypt.hash(viewerPassword, 10);

      await db.insert(users).values([
        {
          name: "Administrator",
          phone: "0700000001",
          username: "admin",
          passwordHash: adminPasswordHash,
          role: "ADMIN",
          status: "ACTIVE",
        },
        {
          name: "John Check-in Staff",
          phone: "0700000003",
          username: "staff1",
          passwordHash: staffPasswordHash,
          role: "CHECK_IN_STAFF",
          entranceId: mainEntranceId,
          status: "ACTIVE",
        },
        {
          name: "Auditor Viewer",
          phone: "0700000004",
          username: "viewer1",
          passwordHash: viewerPasswordHash,
          role: "VIEWER",
          status: "ACTIVE",
        },
      ]);

      // Printed once, to the server log only (never the client/UI), so whoever runs
      // the first deploy can retrieve the bootstrap credentials and hand them out.
      console.log(
        "[seed] First-run accounts created. One-time bootstrap passwords " +
          "(each account must change its password on first login):\n" +
          `  admin   / ${adminPassword}\n` +
          `  staff1  / ${staffPassword}\n` +
          `  viewer1 / ${viewerPassword}`,
      );
    }

    // 4. Default luxury template
    const existingTemplates = await db.select().from(invitationTemplates);
    let activeTemplateId: number;

    const defaultCanvasJson = JSON.stringify({
      width: 1080,
      height: 1350,
      backgroundColor: "#050B0B",
      elements: [
        {
          id: "header_title",
          type: "text",
          field: "EVENT_NAME",
          text: "{{EVENT_NAME}}",
          x: 540,
          y: 120,
          fontSize: 38,
          fontFamily: "Georgia",
          fontWeight: "bold",
          color: "#D8AD4D",
          alignment: "center",
          opacity: 1,
        },
        {
          id: "honoree_sub",
          type: "text",
          field: "HONOREE",
          text: "Honoring {{HONOREE}}",
          x: 540,
          y: 180,
          fontSize: 24,
          fontFamily: "Times New Roman",
          fontWeight: "normal",
          color: "#E7C46F",
          alignment: "center",
          opacity: 0.9,
        },
        {
          id: "guest_label",
          type: "text",
          text: "CORDIALLY INVITES",
          x: 540,
          y: 280,
          fontSize: 18,
          fontFamily: "Georgia",
          fontWeight: "normal",
          color: "#8E9A99",
          alignment: "center",
          opacity: 0.8,
        },
        {
          id: "guest_name",
          type: "text",
          field: "GUEST_NAME",
          text: "{{GUEST_NAME}}",
          x: 540,
          y: 350,
          fontSize: 48,
          fontFamily: "Georgia",
          fontWeight: "bold",
          color: "#FFFFFF",
          alignment: "center",
          opacity: 1,
        },
        {
          id: "invitation_type_seats",
          type: "text",
          field: "INVITATION_TYPE",
          text: "{{INVITATION_TYPE}} INVITATION • {{SEATS}} SEATS",
          x: 540,
          y: 430,
          fontSize: 22,
          fontFamily: "Helvetica",
          fontWeight: "bold",
          color: "#D8AD4D",
          alignment: "center",
          opacity: 1,
        },
        {
          id: "qr_element",
          type: "qr",
          field: "QR_CODE",
          x: 540,
          y: 650,
          width: 280,
          height: 280,
          alignment: "center",
        },
        {
          id: "inv_no",
          type: "text",
          field: "INVITATION_NUMBER",
          text: "INV NO: {{INVITATION_NUMBER}}",
          x: 540,
          y: 830,
          fontSize: 18,
          fontFamily: "Courier New",
          fontWeight: "bold",
          color: "#E7C46F",
          alignment: "center",
          opacity: 1,
        },
        {
          id: "event_details_date",
          type: "text",
          field: "EVENT_DATE",
          text: "DATE: {{EVENT_DATE}} | TIME: {{EVENT_TIME}}",
          x: 540,
          y: 950,
          fontSize: 22,
          fontFamily: "Georgia",
          fontWeight: "normal",
          color: "#FFFFFF",
          alignment: "center",
          opacity: 1,
        },
        {
          id: "venue_detail",
          type: "text",
          field: "VENUE",
          text: "VENUE: {{VENUE}}",
          x: 540,
          y: 1010,
          fontSize: 22,
          fontFamily: "Georgia",
          fontWeight: "normal",
          color: "#FFFFFF",
          alignment: "center",
          opacity: 1,
        },
        {
          id: "dress_code",
          type: "text",
          field: "DRESS_CODE",
          text: "DRESS CODE: {{DRESS_CODE}}",
          x: 540,
          y: 1070,
          fontSize: 20,
          fontFamily: "Georgia",
          fontWeight: "bold",
          color: "#D8AD4D",
          alignment: "center",
          opacity: 1,
        },
        {
          id: "contacts",
          type: "text",
          field: "CONTACT_1",
          text: "RSVP: {{CONTACT_1}} / {{CONTACT_2}}",
          x: 540,
          y: 1140,
          fontSize: 18,
          fontFamily: "Arial",
          fontWeight: "normal",
          color: "#8E9A99",
          alignment: "center",
          opacity: 0.8,
        },
      ],
    });

    if (existingTemplates.length === 0) {
      const [result] = await db.insert(invitationTemplates).values({
        eventId: activeEventId,
        name: "Luxury Black & Gold Template",
        description: "Default official luxury design for Sample Send-Off",
        width: 1080,
        height: 1350,
        orientation: "PORTRAIT",
        canvasJson: defaultCanvasJson,
        isActive: true,
      });
      activeTemplateId = result.insertId;
    } else {
      activeTemplateId = existingTemplates[0].id;
    }

    // 5. Seed Demo Guests & Invitations if none exist
    const existingGuests = await db.select().from(guests);
    if (existingGuests.length === 0) {
      const demoGuestsData = [
        {
          name: "John Peter",
          phone: "0700000003",
          email: "john.peter@example.com",
          category: "VIP",
          notes: "Special VIP seating requested",
          type: "Double",
          seats: 2,
          invNo: `SAMPLE-2026-0001-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        },
        {
          name: "Sarah James",
          phone: "0700000005",
          email: "sarah.j@example.com",
          category: "Guest",
          notes: "Friend of the honoree",
          type: "Single",
          seats: 1,
          invNo: `SAMPLE-2026-0002-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        },
        {
          name: "Michael Joseph",
          phone: "0700000006",
          email: "m.joseph@example.com",
          category: "Family",
          notes: "Close Family Member",
          type: "Family",
          seats: 4,
          invNo: `SAMPLE-2026-0003-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
        },
      ];

      for (const guestItem of demoGuestsData) {
        const [guestResult] = await db.insert(guests).values({
          eventId: activeEventId,
          name: guestItem.name,
          phone: guestItem.phone,
          email: guestItem.email,
          category: guestItem.category,
          notes: guestItem.notes,
        });

        const rawToken = crypto.randomBytes(16).toString("hex");
        const hashedToken = crypto
          .createHash("sha256")
          .update(rawToken)
          .digest("hex");

        await db.insert(invitations).values({
          guestId: guestResult.insertId,
          eventId: activeEventId,
          templateId: activeTemplateId,
          invitationNumber: guestItem.invNo,
          invitationType: guestItem.type,
          seats: guestItem.seats,
          tokenRaw: rawToken,
          tokenHash: hashedToken,
          status: "VALID",
        });
      }
    }
  } catch (error) {
    console.error("Database seed error:", error);
  }
}
