import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { getSession, logAuditAction } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteParams) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const staffId = Number(id);
    const body = await request.json();
    const { name, phone, role, entranceId, status, newPassword } = body;

    const [existing] = await db.select().from(users).where(eq(users.id, staffId)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
    }

    const updatePayload: Record<string, unknown> = {
      name: name ? String(name).trim() : existing.name,
      phone: phone !== undefined ? (phone ? String(phone).trim() : null) : existing.phone,
      role: role || existing.role,
      entranceId: entranceId !== undefined ? (entranceId ? Number(entranceId) : null) : existing.entranceId,
      status: status || existing.status,
      updatedAt: new Date(),
    };

    if (newPassword) {
      if (String(newPassword).length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters long" },
          { status: 400 },
        );
      }
      updatePayload.passwordHash = await bcrypt.hash(newPassword, 10);
      // Force the staff member to set their own password on next login rather than keep the admin-issued one.
      updatePayload.mustChangePassword = true;
    }

    await db.update(users).set(updatePayload).where(eq(users.id, staffId));

    await logAuditAction(session.userId, "UPDATE_STAFF_USER", "users", staffId, {
      username: existing.username,
      passwordReset: Boolean(newPassword),
    });

    return NextResponse.json({
      success: true,
      staff: { id: staffId, username: existing.username, ...updatePayload, passwordHash: undefined },
    });
  } catch (error) {
    console.error("Update staff error:", error);
    return NextResponse.json({ error: "Failed to update staff member" }, { status: 500 });
  }
}
