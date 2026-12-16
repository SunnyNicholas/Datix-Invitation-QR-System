import { db } from "@/db";
import { guests, invitations, events, contributions, messageLogs } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { normalizePhoneNumber } from "./phone";
import { sendWhatsAppTemplate } from "./whatsapp";
import { sendSms } from "./sms";
import {
  invitationSmsText,
  invitationWhatsAppParams,
  eventReminderSmsText,
  eventReminderWhatsAppParams,
  contributionReminderSmsText,
  contributionReminderWhatsAppParams,
} from "./templates";

export type Channel = "whatsapp" | "sms";

export interface ChannelResult {
  channel: Channel;
  status: "SENT" | "FAILED" | "NOT_CONFIGURED" | "NO_PHONE";
  error?: string;
}

async function logMessage(entry: {
  eventId?: number | null;
  guestId?: number | null;
  invitationId?: number | null;
  channel: Channel;
  messageType: "INVITATION" | "EVENT_REMINDER" | "CONTRIBUTION_REMINDER";
  recipient?: string | null;
  status: "SENT" | "FAILED" | "NOT_CONFIGURED";
  providerMessageId?: string;
  errorMessage?: string;
}) {
  await db.insert(messageLogs).values({
    eventId: entry.eventId ?? null,
    guestId: entry.guestId ?? null,
    invitationId: entry.invitationId ?? null,
    channel: entry.channel.toUpperCase(),
    messageType: entry.messageType,
    recipient: entry.recipient ?? null,
    status: entry.status,
    providerMessageId: entry.providerMessageId ?? null,
    errorMessage: entry.errorMessage ?? null,
  });
}

async function dispatch(
  phone: string | null,
  channel: Channel,
  whatsappTemplateEnvVar: string,
  whatsappParams: string[],
  smsText: string,
  log: { eventId?: number | null; guestId?: number | null; invitationId?: number | null; messageType: "INVITATION" | "EVENT_REMINDER" | "CONTRIBUTION_REMINDER" },
): Promise<ChannelResult> {
  const normalized = normalizePhoneNumber(phone);
  if (!normalized) {
    return { channel, status: "NO_PHONE" };
  }

  if (channel === "whatsapp") {
    const templateName = process.env[whatsappTemplateEnvVar];
    if (!templateName) {
      await logMessage({ ...log, channel, recipient: normalized, status: "NOT_CONFIGURED", errorMessage: `${whatsappTemplateEnvVar} not set` });
      return { channel, status: "NOT_CONFIGURED", error: `${whatsappTemplateEnvVar} not set` };
    }
    const result = await sendWhatsAppTemplate(normalized, templateName, whatsappParams);
    await logMessage({
      ...log,
      channel,
      recipient: normalized,
      status: result.success ? "SENT" : result.error === "not_configured" ? "NOT_CONFIGURED" : "FAILED",
      providerMessageId: result.providerMessageId,
      errorMessage: result.error,
    });
    return {
      channel,
      status: result.success ? "SENT" : result.error === "not_configured" ? "NOT_CONFIGURED" : "FAILED",
      error: result.error,
    };
  }

  const result = await sendSms(normalized, smsText);
  await logMessage({
    ...log,
    channel,
    recipient: normalized,
    status: result.success ? "SENT" : result.error === "not_configured" ? "NOT_CONFIGURED" : "FAILED",
    providerMessageId: result.providerMessageId,
    errorMessage: result.error,
  });
  return {
    channel,
    status: result.success ? "SENT" : result.error === "not_configured" ? "NOT_CONFIGURED" : "FAILED",
    error: result.error,
  };
}

async function loadGuestBundle(guestId: number) {
  const [row] = await db
    .select({ guest: guests, invitation: invitations, event: events })
    .from(guests)
    .innerJoin(invitations, eq(guests.id, invitations.guestId))
    .innerJoin(events, eq(guests.eventId, events.id))
    .where(eq(guests.id, guestId))
    .limit(1);
  return row || null;
}

export async function sendInvitationToGuest(
  guestId: number,
  channels: Channel[] = ["whatsapp", "sms"],
): Promise<ChannelResult[]> {
  const bundle = await loadGuestBundle(guestId);
  if (!bundle) return channels.map((channel) => ({ channel, status: "FAILED" as const, error: "Guest not found" }));

  const { guest, invitation, event } = bundle;
  const eventInfo = { name: event.name, date: event.date, time: event.time, venue: event.venue };
  const invInfo = { guestName: guest.name, invitationNumber: invitation.invitationNumber, seats: invitation.seats };

  const results: ChannelResult[] = [];
  for (const channel of channels) {
    results.push(
      await dispatch(
        guest.phone,
        channel,
        "WHATSAPP_TEMPLATE_INVITATION",
        invitationWhatsAppParams(eventInfo, invInfo),
        invitationSmsText(eventInfo, invInfo),
        { eventId: event.id, guestId: guest.id, invitationId: invitation.id, messageType: "INVITATION" },
      ),
    );
  }
  return results;
}

export async function sendEventReminderToGuest(guestId: number): Promise<ChannelResult[]> {
  const bundle = await loadGuestBundle(guestId);
  if (!bundle) return [{ channel: "whatsapp", status: "FAILED", error: "Guest not found" }];

  const { guest, invitation, event } = bundle;
  const eventInfo = { name: event.name, date: event.date, time: event.time, venue: event.venue };
  const invInfo = { guestName: guest.name, invitationNumber: invitation.invitationNumber, seats: invitation.seats };

  const results: ChannelResult[] = [];
  for (const channel of ["whatsapp", "sms"] as Channel[]) {
    results.push(
      await dispatch(
        guest.phone,
        channel,
        "WHATSAPP_TEMPLATE_EVENT_REMINDER",
        eventReminderWhatsAppParams(eventInfo, invInfo),
        eventReminderSmsText(eventInfo, invInfo),
        { eventId: event.id, guestId: guest.id, invitationId: invitation.id, messageType: "EVENT_REMINDER" },
      ),
    );
  }
  return results;
}

export async function sendContributionReminder(contributionId: number): Promise<ChannelResult[]> {
  const [row] = await db
    .select({ contribution: contributions, guest: guests, event: events })
    .from(contributions)
    .innerJoin(guests, eq(contributions.guestId, guests.id))
    .innerJoin(events, eq(contributions.eventId, events.id))
    .where(eq(contributions.id, contributionId))
    .limit(1);

  if (!row) return [{ channel: "whatsapp", status: "FAILED", error: "Contribution not found" }];

  const { contribution, guest, event } = row;
  const info = {
    guestName: guest.name,
    eventName: event.name,
    amountPledged: contribution.amountPledged,
    amountPaid: contribution.amountPaid,
    currency: contribution.currency,
  };

  const results: ChannelResult[] = [];
  for (const channel of ["whatsapp", "sms"] as Channel[]) {
    results.push(
      await dispatch(
        guest.phone,
        channel,
        "WHATSAPP_TEMPLATE_CONTRIBUTION_REMINDER",
        contributionReminderWhatsAppParams(info),
        contributionReminderSmsText(info),
        { eventId: event.id, guestId: guest.id, messageType: "CONTRIBUTION_REMINDER" },
      ),
    );
  }
  return results;
}

/**
 * Sends event reminders to every guest in an event that hasn't already
 * received one, unless `force` is set (used by the manual "send now" action
 * to allow a second wave). Returns a tally, not per-guest detail.
 */
export async function sendRemindersForEvent(
  eventId: number,
  options: { force?: boolean } = {},
): Promise<{ attempted: number; sent: number; skipped: number }> {
  const guestRows = await db.select({ id: guests.id }).from(guests).where(eq(guests.eventId, eventId));

  let sent = 0;
  let skipped = 0;

  for (const g of guestRows) {
    if (!options.force) {
      const existing = await db
        .select({ id: messageLogs.id })
        .from(messageLogs)
        .where(
          and(
            eq(messageLogs.guestId, g.id),
            eq(messageLogs.eventId, eventId),
            eq(messageLogs.messageType, "EVENT_REMINDER"),
            eq(messageLogs.status, "SENT"),
          ),
        )
        .limit(1);
      if (existing.length > 0) {
        skipped++;
        continue;
      }
    }

    const results = await sendEventReminderToGuest(g.id);
    if (results.some((r) => r.status === "SENT")) sent++;
  }

  return { attempted: guestRows.length, sent, skipped };
}
