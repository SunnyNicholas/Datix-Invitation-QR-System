import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createSessionCookie, createPending2FACookie, logAuditAction } from "@/lib/auth";
import { seedDatabase } from "@/lib/seed";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    if (!(await checkRateLimit(`login:${ip}`, 10, 5 * 60 * 1000))) {
      return NextResponse.json(
        { error: "Too many login attempts. Please try again in a few minutes." },
        { status: 429 },
      );
    }

    await seedDatabase();
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json({ error: "Username and password are required" }, { status: 400 });
    }

    const [user] = await db.select().from(users).where(eq(users.username, username.trim())).limit(1);

    if (!user || user.status !== "ACTIVE") {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    if (user.totpEnabled) {
      await createPending2FACookie(user.id);
      return NextResponse.json({ success: true, requires2FA: true });
    }

    const sessionPayload = {
      userId: user.id,
      username: user.username,
      name: user.name,
      role: user.role as "ADMIN" | "CHECK_IN_STAFF" | "VIEWER",
      entranceId: user.entranceId,
      mustChangePassword: user.mustChangePassword,
    };

    await createSessionCookie(sessionPayload);
    await logAuditAction(user.id, "USER_LOGIN", "users", user.id, { username: user.username });

    return NextResponse.json({
      success: true,
      user: sessionPayload,
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
