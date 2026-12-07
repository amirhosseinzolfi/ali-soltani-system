import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb, hashPin } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  const db = getDb();
  const users = db
    .prepare(
      "SELECT id, name, username, role, phone, specialty, avatar_color, active, created_at FROM users ORDER BY role ASC, id ASC"
    )
    .all();

  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "فقط مدیریت می‌تواند کاربر جدید ایجاد کند." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const username = String(body.username || "").trim().toLowerCase();
    const pin = String(body.pin || "1234").trim();
    const role = body.role === "admin" ? "admin" : "worker";
    const phone = String(body.phone || "").trim();
    const specialty = String(body.specialty || "مشاور املاک باغ‌ویلا").trim();
    const avatarColor = String(body.avatar_color || "#059669");

    if (!name || !username || !pin) {
      return NextResponse.json({ error: "نام، نام کاربری و رمز ورود الزامی است." }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT id FROM users WHERE LOWER(username) = ?").get(username);
    if (existing) {
      return NextResponse.json({ error: "این نام کاربری قبلاً ثبت شده است." }, { status: 409 });
    }

    const res = db
      .prepare(
        "INSERT INTO users (name, username, pin_hash, role, phone, specialty, avatar_color) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .run(name, username, hashPin(pin), role, phone, specialty, avatarColor);

    return NextResponse.json({ id: Number(res.lastInsertRowid) });
  } catch {
    return NextResponse.json({ error: "خطا در ایجاد کاربر." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const targetId = Number(body.id);
    if (!targetId) {
      return NextResponse.json({ error: "شناسه کاربر نامعتبر است." }, { status: 400 });
    }

    const db = getDb();
    if (typeof body.active === "boolean") {
      db.prepare("UPDATE users SET active = ? WHERE id = ?").run(body.active ? 1 : 0, targetId);
    }
    if (body.pin && String(body.pin).trim()) {
      db.prepare("UPDATE users SET pin_hash = ? WHERE id = ?").run(
        hashPin(String(body.pin).trim()),
        targetId
      );
    }
    if (body.specialty !== undefined) {
      db.prepare("UPDATE users SET specialty = ? WHERE id = ?").run(
        String(body.specialty).trim(),
        targetId
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "خطا در بروزرسانی کاربر." }, { status: 500 });
  }
}
