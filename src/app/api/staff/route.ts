import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, entrances } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { getSession, logAuditAction } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const staffList = await db
      .select({
        id: users.id,
        name: users.name,
        phone: users.phone,
        username: users.username,
        role: users.role,
        status: users.status,
        entranceId: users.entranceId,
        createdAt: users.createdAt,
        entranceName: entrances.name,
      })
      .from(users)
      .leftJoin(entrances, eq(users.entranceId, entrances.id));

    return NextResponse.json({ staff: staffList });
  } catch (error) {
    console.error("Fetch staff error:", error);
    return NextResponse.json(
      { error: "Failed to fetch staff list" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { name, phone, username, password, role, entranceId, status } = body;

    if (!name || !username || !password) {
      return NextResponse.json(
        { error: "Name, username, and password are required" },
        { status: 400 },
      );
    }

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.username, username.trim()))
      .limit(1);
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Username already exists" },
        { status: 400 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const insertPayload = {
      name: name.trim(),
      phone: phone ? phone.trim() : null,
      username: username.trim(),
      passwordHash,
      role: role || "CHECK_IN_STAFF",
      entranceId: entranceId ? Number(entranceId) : null,
      status: status || "ACTIVE",
    };

    // Execute insert statement without .returning()
    const [insertResult] = await db.insert(users).values(insertPayload);

    const newStaffId = insertResult.insertId;

    await logAuditAction(
      session.userId,
      "CREATE_STAFF_USER",
      "users",
      newStaffId,
      {
        username: insertPayload.username,
        role: insertPayload.role,
      },
    );

    return NextResponse.json({
      success: true,
      staff: {
        id: newStaffId,
        name: insertPayload.name,
        username: insertPayload.username,
        role: insertPayload.role,
      },
    });
  } catch (error) {
    console.error("Create staff error:", error);
    return NextResponse.json(
      { error: "Failed to create staff member" },
      { status: 500 },
    );
  }
}
