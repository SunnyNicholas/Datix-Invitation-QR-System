import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { generateTotpSecret, buildTotpOtpauthUrl } from "@/lib/totp";

// Generates a new (unconfirmed) TOTP secret for the signed-in account.
// It only takes effect once POST /api/auth/2fa/enable verifies a code
// generated from it — see that route for why totpEnabled stays false here.
export async function POST() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const secret = generateTotpSecret();
    await db.update(users).set({ totpSecret: secret }).where(eq(users.id, session.userId));

    const otpauthUrl = buildTotpOtpauthUrl(secret, session.username);

    return NextResponse.json({ secret, otpauthUrl });
  } catch (error) {
    console.error("2FA setup error:", error);
    return NextResponse.json({ error: "Failed to start two-factor setup" }, { status: 500 });
  }
}
