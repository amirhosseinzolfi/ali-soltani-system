import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "فقط مدیریت دسترسی ثبت امتیاز تشویقی دارد." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const userId = Number(body.user_id);
    const points = Number(body.points);
    const reason = String(body.reason || "").trim();
    const category = String(body.category || "bonus");

    if (!userId || !Number.isFinite(points) || points === 0 || !reason) {
      return NextResponse.json({ error: "مشخصات امتیاز و دلیل آن را کامل وارد کنید." }, { status: 400 });
    }

    const db = getDb();
    db.prepare(
      "INSERT INTO point_events (user_id, points, reason, category, created_by) VALUES (?, ?, ?, ?, ?)"
    ).run(userId, points, reason, category, user.id);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "خطا در ثبت امتیاز تشویقی." }, { status: 500 });
  }
}

