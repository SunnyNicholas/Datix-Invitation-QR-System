export function getAppBaseUrl(): string {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function invitationLink(invitationNumber: string): string {
  return `${getAppBaseUrl()}/invitation/${encodeURIComponent(invitationNumber)}`;
}

interface EventInfo {
  name: string;
  date: string;
  time: string;
  venue: string;
}

interface InvitationInfo {
  guestName: string;
  invitationNumber: string;
  seats: number;
}

export function invitationSmsText(event: EventInfo, invitation: InvitationInfo): string {
  return (
    `Hello ${invitation.guestName}, you're invited to ${event.name} on ${event.date} at ${event.time}, ` +
    `${event.venue}. Your invitation ${invitation.invitationNumber} (${invitation.seats} seat(s)). ` +
    `View your digital card: ${invitationLink(invitation.invitationNumber)}`
  );
}

// Body params fill the approved WhatsApp template's {{1}}, {{2}}, ... placeholders in order.
export function invitationWhatsAppParams(event: EventInfo, invitation: InvitationInfo): string[] {
  return [
    invitation.guestName,
    event.name,
    `${event.date} ${event.time}`,
    event.venue,
    invitation.invitationNumber,
    invitationLink(invitation.invitationNumber),
  ];
}

export function eventReminderSmsText(event: EventInfo, invitation: InvitationInfo): string {
  return (
    `Reminder: ${event.name} is coming up on ${event.date} at ${event.time}, ${event.venue}. ` +
    `Please bring your invitation ${invitation.invitationNumber}. See you there!`
  );
}

export function eventReminderWhatsAppParams(event: EventInfo, invitation: InvitationInfo): string[] {
  return [
    invitation.guestName,
    event.name,
    `${event.date} ${event.time}`,
    event.venue,
    invitation.invitationNumber,
  ];
}

interface ContributionInfo {
  guestName: string;
  eventName: string;
  amountPledged: number;
  amountPaid: number;
  currency: string;
}

export function contributionReminderSmsText(c: ContributionInfo): string {
  const balance = Math.max(0, c.amountPledged - c.amountPaid);
  return (
    `Hello ${c.guestName}, a friendly reminder on your contribution towards ${c.eventName}: ` +
    `pledged ${c.amountPledged} ${c.currency}, paid ${c.amountPaid} ${c.currency}, ` +
    `balance ${balance} ${c.currency}. Thank you for your support!`
  );
}

export function contributionReminderWhatsAppParams(c: ContributionInfo): string[] {
  const balance = Math.max(0, c.amountPledged - c.amountPaid);
  return [
    c.guestName,
    c.eventName,
    `${c.amountPledged} ${c.currency}`,
    `${c.amountPaid} ${c.currency}`,
    `${balance} ${c.currency}`,
  ];
}
