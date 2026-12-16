import { NextResponse } from "next/server";
import { db } from "@/db";
import { messageLogs, guests } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { resolveEventId } from "@/lib/event-context";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const eventId = await resolveEventId(searchParams.get("eventId"));

    const logs = await db
      .select({
        id: messageLogs.id,
        guestName: guests.name,
        channel: messageLogs.channel,
        messageType: messageLogs.messageType,
        recipient: messageLogs.recipient,
        status: messageLogs.status,
        errorMessage: messageLogs.errorMessage,
        createdAt: messageLogs.createdAt,
      })
      .from(messageLogs)
      .leftJoin(guests, eq(messageLogs.guestId, guests.id))
      .where(eq(messageLogs.eventId, eventId))
      .orderBy(desc(messageLogs.createdAt))
      .limit(200);

    return NextResponse.json({ logs });
  } catch (error) {
    console.error("Fetch message log error:", error);
    return NextResponse.json({ error: "Failed to fetch message log" }, { status: 500 });
  }
}
