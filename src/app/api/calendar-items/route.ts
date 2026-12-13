import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const targetUserId = searchParams.get("userId");
  const mine = searchParams.get("mine");

  const db = getDb();
  let query = `
    SELECT ci.*, u.name as user_name, u.avatar_color
    FROM calendar_items ci
    JOIN users u ON u.id = ci.user_id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];

  if (user.role !== "admin" || mine === "1") {
    query += " AND ci.user_id = ?";
    params.push(user.id);
  } else if (targetUserId && targetUserId !== "all") {
    query += " AND ci.user_id = ?";
    params.push(Number(targetUserId));
  }

  if (start && end) {
    query += " AND ci.item_date >= ? AND ci.item_date <= ?";
    params.push(start, end);
  }

  query += " ORDER BY ci.item_date ASC, ci.id DESC";
  const items = db.prepare(query).all(...params);

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const itemDate = String(body.item_date || "").trim();
    const kind = body.kind === "note" ? "note" : "task";
    const content = String(body.content || "").trim();

    if (!itemDate || !content) {
      return NextResponse.json({ error: "تاریخ و متن یادداشت یا کار الزامی است." }, { status: 400 });
    }

    const db = getDb();
    const res = db
      .prepare(
        "INSERT INTO calendar_items (user_id, item_date, kind, content, done) VALUES (?, ?, ?, ?, 0)"
      )
      .run(user.id, itemDate, kind, content);

    const created = db
      .prepare(
        `SELECT ci.*, u.name as user_name, u.avatar_color
         FROM calendar_items ci JOIN users u ON u.id = ci.user_id
         WHERE ci.id = ?`
      )
      .get(Number(res.lastInsertRowid));

    return NextResponse.json({ item: created });
  } catch {
    return NextResponse.json({ error: "خطا در ثبت مورد." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = Number(body.id);
    if (!id) {
      return NextResponse.json({ error: "شناسه نامعتبر است." }, { status: 400 });
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT user_id FROM calendar_items WHERE id = ?")
      .get(id) as { user_id: number } | undefined;

    if (!existing) {
      return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
    }
    if (existing.user_id !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 403 });
    }

    if (typeof body.done === "boolean") {
      db.prepare("UPDATE calendar_items SET done = ? WHERE id = ?").run(body.done ? 1 : 0, id);
    }
    if (typeof body.content === "string" && body.content.trim()) {
      db.prepare("UPDATE calendar_items SET content = ? WHERE id = ?").run(body.content.trim(), id);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "خطا در بروزرسانی." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));
    if (!id) {
      return NextResponse.json({ error: "شناسه نامعتبر است." }, { status: 400 });
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT user_id FROM calendar_items WHERE id = ?")
      .get(id) as { user_id: number } | undefined;

    if (!existing) {
      return NextResponse.json({ error: "مورد یافت نشد." }, { status: 404 });
    }
    if (existing.user_id !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 403 });
    }

    db.prepare("DELETE FROM calendar_items WHERE id = ?").run(id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "خطا در حذف مورد." }, { status: 500 });
  }
}
