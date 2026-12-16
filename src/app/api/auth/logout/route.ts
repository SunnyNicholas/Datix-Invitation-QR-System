import { NextResponse } from "next/server";
import { destroySession, getSession, logAuditAction } from "@/lib/auth";

export async function POST() {
  const session = await getSession();
  if (session) {
    await logAuditAction(session.userId, "USER_LOGOUT", "users", session.userId);
  }
  await destroySession();
  return NextResponse.json({ success: true });
}
