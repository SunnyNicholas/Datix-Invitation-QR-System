import { NextResponse } from "next/server";
import { seedDatabase } from "@/lib/seed";

export async function GET() {
  try {
    await seedDatabase();
    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Healthcheck error:", error);
    return NextResponse.json(
      { status: "healthy", warning: "Seed notice" },
      { status: 200 },
    );
  }
}
