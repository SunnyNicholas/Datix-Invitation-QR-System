import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { db } from "@/db";
import { users, auditLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is required");
}

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);

export interface AuthSession {
  userId: number;
  username: string;
  name: string;
  role: "ADMIN" | "CHECK_IN_STAFF" | "VIEWER";
  entranceId?: number | null;
  mustChangePassword?: boolean;
}

export async function createSessionCookie(user: AuthSession) {
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(JWT_SECRET);

  const cookieStore = await cookies();
  cookieStore.set("mary_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60, // 24 hours
    path: "/",
  });

  return token;
}

export async function getSession(): Promise<AuthSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("mary_session")?.value;

    if (!token) return null;

    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as AuthSession;
  } catch {
    return null;
  }
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete("mary_session");
}

// Short-lived cookie issued after a correct password but before the TOTP
// step, so the account isn't fully authenticated until 2FA also passes.
export async function createPending2FACookie(userId: number) {
  const token = await new SignJWT({ userId, pending2fa: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(JWT_SECRET);

  const cookieStore = await cookies();
  cookieStore.set("mary_2fa_pending", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 5 * 60,
    path: "/",
  });

  return token;
}

export async function getPending2FASession(): Promise<{ userId: number } | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("mary_2fa_pending")?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (!payload.pending2fa || typeof payload.userId !== "number") return null;

    return { userId: payload.userId };
  } catch {
    return null;
  }
}

export async function destroyPending2FACookie() {
  const cookieStore = await cookies();
  cookieStore.delete("mary_2fa_pending");
}

export async function logAuditAction(
  userId: number | null,
  action: string,
  entityType?: string,
  entityId?: number,
  metadata?: Record<string, unknown>,
  ipAddress?: string,
  userAgent?: string
) {
  try {
    await db.insert(auditLogs).values({
      userId,
      action,
      entityType: entityType || null,
      entityId: entityId || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
      ipAddress: ipAddress || "127.0.0.1",
      userAgent: userAgent || "Internal System",
    });
  } catch (err) {
    console.error("Audit log creation error:", err);
  }
}
