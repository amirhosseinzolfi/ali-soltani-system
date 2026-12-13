import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getLeaderboard } from "@/lib/queries";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  const leaderboard = getLeaderboard();
  const db = getDb();
  const recentBonuses = db
    .prepare(
      `SELECT pe.id, pe.points, pe.reason, pe.category, pe.created_at, u.name as user_name, u.avatar_color
       FROM point_events pe
       JOIN users u ON u.id = pe.user_id
       ORDER BY pe.created_at DESC
       LIMIT 10`
    )
    .all();

  return NextResponse.json({ leaderboard, recentBonuses });
}

