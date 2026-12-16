import { db } from "@/db";
import { invitations, invitationTemplates, events } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import crypto from "crypto";

export function getDefaultSeatsForType(type: string, userSeats?: number): number {
  if (userSeats && userSeats > 0) return userSeats;
  switch (type?.toLowerCase()) {
    case "single":
      return 1;
    case "double":
      return 2;
    case "triple":
      return 3;
    case "family":
      return 4;
    case "vip":
      return 2;
    default:
      return 1;
  }
}

export async function generateUniqueInvitationNumber(eventId: number): Promise<string> {
  const event = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  const prefix = event[0]?.name ? event[0].name.split(" ")[0].toUpperCase().replace(/[^A-Z]/g, "") : "MARY";
  const year = new Date().getFullYear();

  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(invitations)
    .where(eq(invitations.eventId, eventId));

  const nextCount = Number(countResult[0]?.count || 0) + 1;

  // A random suffix is appended (not just the sequential count) so invitation
  // numbers can't be enumerated by guessing MARY-2026-0001, 0002, ... — the
  // public lookup endpoint accepts either the number or the raw QR token.
  const randomSuffix = () => crypto.randomBytes(4).toString("hex").toUpperCase();

  let formattedNumber = `${prefix}-${year}-${String(nextCount).padStart(4, "0")}-${randomSuffix()}`;

  // Verify uniqueness
  let exists = await db.select().from(invitations).where(eq(invitations.invitationNumber, formattedNumber)).limit(1);
  let attempts = 0;
  while (exists.length > 0 && attempts < 50) {
    attempts++;
    formattedNumber = `${prefix}-${year}-${String(nextCount).padStart(4, "0")}-${randomSuffix()}`;
    exists = await db.select().from(invitations).where(eq(invitations.invitationNumber, formattedNumber)).limit(1);
  }

  return formattedNumber;
}

export function generateSecureToken() {
  const tokenRaw = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(tokenRaw).digest("hex");
  return { tokenRaw, tokenHash };
}

export async function getActiveTemplateForEvent(eventId: number) {
  const activeTpls = await db
    .select()
    .from(invitationTemplates)
    .where(sql`${invitationTemplates.eventId} = ${eventId} AND ${invitationTemplates.isActive} = true`)
    .limit(1);

  if (activeTpls.length > 0) return activeTpls[0];

  const anyTpls = await db.select().from(invitationTemplates).where(eq(invitationTemplates.eventId, eventId)).limit(1);
  return anyTpls[0] || null;
}
