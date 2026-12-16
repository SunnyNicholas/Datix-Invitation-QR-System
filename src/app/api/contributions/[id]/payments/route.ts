import { NextResponse } from "next/server";
import { db } from "@/db";
import { contributions } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "CHECK_IN_STAFF")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const contributionId = Number(id);
    const body = await request.json();
    const { amount } = body;

    if (!amount || Number(amount) <= 0) {
      return NextResponse.json({ error: "A positive payment amount is required" }, { status: 400 });
    }

    const [existing] = await db.select().from(contributions).where(eq(contributions.id, contributionId)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Contribution not found" }, { status: 404 });
    }

    // Atomic increment to avoid lost updates from concurrent payment entries.
    await db
      .update(contributions)
      .set({ amountPaid: sql`${contributions.amountPaid} + ${Number(amount)}`, updatedAt: new Date() })
      .where(eq(contributions.id, contributionId));

    const [updated] = await db.select().from(contributions).where(eq(contributions.id, contributionId)).limit(1);
    const newStatus =
      updated.amountPaid <= 0 ? "PLEDGED" : updated.amountPaid >= updated.amountPledged ? "PAID" : "PARTIAL";

    await db.update(contributions).set({ status: newStatus }).where(eq(contributions.id, contributionId));

    await logAuditAction(session.userId, "RECORD_CONTRIBUTION_PAYMENT", "contributions", contributionId, {
      amount: Number(amount),
    });

    return NextResponse.json({ success: true, contribution: { ...updated, status: newStatus } });
  } catch (error) {
    console.error("Record contribution payment error:", error);
    return NextResponse.json({ error: "Failed to record payment" }, { status: 500 });
  }
}
