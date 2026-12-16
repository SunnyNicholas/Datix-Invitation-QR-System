import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isWhatsAppConfigured } from "@/lib/messaging/whatsapp";
import { isSmsConfigured } from "@/lib/messaging/sms";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  return NextResponse.json({
    whatsapp: isWhatsAppConfigured(),
    sms: isSmsConfigured(),
  });
}
