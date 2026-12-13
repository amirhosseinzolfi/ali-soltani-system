import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  const db = getDb();
  const quickAccounts = db
    .prepare(
      "SELECT id, name, username, role, specialty, avatar_color FROM users WHERE active = 1 ORDER BY role ASC, id ASC"
    )
    .all();

  return NextResponse.json({ user, quickAccounts });
}

