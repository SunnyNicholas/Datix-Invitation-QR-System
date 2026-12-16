import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  getPending2FASession,
  destroyPending2FACookie,
  createSessionCookie,
  logAuditAction,
} from "@/lib/auth";
import { verifyTotpCode } from "@/lib/totp";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

// Second step of login once /api/auth/login has flagged requires2FA=true.
// A 6-digit code only has 1,000,000 combinations, so this endpoint is rate
// limited per IP *and* per pending account — the latter also protects an
// account being targeted from across many different (or spoofed) IPs.
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!(await checkRateLimit(`2fa-verify-ip:${ip}`, 10, 5 * 60 * 1000))) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again shortly." },
        { status: 429 },
      );
    }

    const pending = await getPending2FASession();
    if (!pending) {
      return NextResponse.json(
        { error: "Your login session expired. Please sign in again." },
        { status: 401 },
      );
    }

    if (!(await checkRateLimit(`2fa-verify-user:${pending.userId}`, 8, 5 * 60 * 1000))) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again shortly." },
        { status: 429 },
      );
    }

    const { code } = await request.json();

    const [user] = await db.select().from(users).where(eq(users.id, pending.userId)).limit(1);
    if (!user || user.status !== "ACTIVE" || !user.totpEnabled || !user.totpSecret) {
      await destroyPending2FACookie();
      return NextResponse.json({ error: "Two-factor auth is not active for this account." }, { status: 400 });
    }

    if (!verifyTotpCode(user.totpSecret, String(code || ""))) {
      return NextResponse.json({ error: "Invalid code. Please try again." }, { status: 401 });
    }

    await destroyPending2FACookie();

    const sessionPayload = {
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role as "ADMIN" | "CHECK_IN_STAFF" | "VIEWER",
      entranceId: user.entranceId,
      mustChangePassword: user.mustChangePassword,
    };

    await createSessionCookie(sessionPayload);
    await logAuditAction(user.id, "USER_LOGIN_2FA", "users", user.id, { username: user.username });

    return NextResponse.json({ success: true, user: sessionPayload });
  } catch (error) {
    console.error("2FA verify error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
