import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";
import { verifyTotpCode } from "@/lib/totp";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

// Confirms the account actually scanned the QR from /setup correctly before
// turning 2FA on — otherwise a typo'd secret would permanently lock the
// account out at the next login.
export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = getClientIp(request);
  if (!(await checkRateLimit(`2fa-enable:${ip}`, 10, 5 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many attempts. Please try again shortly." }, { status: 429 });
  }

  try {
    const { code } = await request.json();

    const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
    if (!user?.totpSecret) {
      return NextResponse.json(
        { error: "Start setup first by requesting a QR code." },
        { status: 400 },
      );
    }

    if (!verifyTotpCode(user.totpSecret, String(code || ""))) {
      return NextResponse.json({ error: "Incorrect code. Please try again." }, { status: 400 });
    }

    await db.update(users).set({ totpEnabled: true }).where(eq(users.id, session.userId));
    await logAuditAction(session.userId, "ENABLE_2FA", "users", session.userId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("2FA enable error:", error);
    return NextResponse.json({ error: "Failed to enable two-factor auth" }, { status: 500 });
  }
}
