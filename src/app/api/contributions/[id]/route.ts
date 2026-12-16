import { NextResponse } from "next/server";
import { db } from "@/db";
import { contributions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession, logAuditAction } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

function computeStatus(pledged: number, paid: number): string {
  if (paid <= 0) return "PLEDGED";
  if (paid >= pledged) return "PAID";
  return "PARTIAL";
}

export async function PUT(request: Request, { params }: RouteParams) {
  const session = await getSession();
  if (!session || (session.role !== "ADMIN" && session.role !== "CHECK_IN_STAFF")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const contributionId = Number(id);
    const body = await request.json();
    const { amountPledged, dueDate, notes, status } = body;

    const [existing] = await db.select().from(contributions).where(eq(contributions.id, contributionId)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Contribution not found" }, { status: 404 });
    }

    const updatePayload = {
      amountPledged: amountPledged !== undefined ? Number(amountPledged) : existing.amountPledged,
      dueDate: dueDate !== undefined ? dueDate : existing.dueDate,
      notes: notes !== undefined ? notes : existing.notes,
      status: status || computeStatus(
        amountPledged !== undefined ? Number(amountPledged) : existing.amountPledged,
        existing.amountPaid,
      ),
      updatedAt: new Date(),
    };

    await db.update(contributions).set(updatePayload).where(eq(contributions.id, contributionId));

    await logAuditAction(session.userId, "UPDATE_CONTRIBUTION", "contributions", contributionId, body);

    return NextResponse.json({ success: true, contribution: { ...existing, ...updatePayload } });
  } catch (error) {
    console.error("Update contribution error:", error);
    return NextResponse.json({ error: "Failed to update contribution" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const contributionId = Number(id);

    await db.delete(contributions).where(eq(contributions.id, contributionId));

    await logAuditAction(session.userId, "DELETE_CONTRIBUTION", "contributions", contributionId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete contribution error:", error);
    return NextResponse.json({ error: "Failed to delete contribution" }, { status: 500 });
  }
}
