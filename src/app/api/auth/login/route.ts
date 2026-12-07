import { NextResponse } from "next/server";
import { getDb, hashPin } from "@/lib/db";
import { getSessionCookieName, signSessionToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body.username || "").trim().toLowerCase();
    const pin = String(body.pin || "").trim();
    const rememberMe = body.rememberMe !== false;

    if (!username || !pin) {
      return NextResponse.json({ error: "نام کاربری و رمز ورود الزامی است." }, { status: 400 });
    }

    const db = getDb();
    const user = db
      .prepare(
        "SELECT id, name, username, role, phone, specialty, avatar_color, active, pin_hash FROM users WHERE LOWER(username) = ?"
      )
      .get(username) as
      | {
          id: number;
          name: string;
          username: string;
          role: "admin" | "worker";
          phone: string;
          specialty: string;
          avatar_color: string;
          active: number;
          pin_hash: string;
        }
      | undefined;

    if (!user || user.active !== 1 || user.pin_hash !== hashPin(pin)) {
      return NextResponse.json({ error: "نام کاربری یا رمز ورود اشتباه است." }, { status: 401 });
    }

    const token = signSessionToken(user.id);
    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        phone: user.phone,
        specialty: user.specialty,
        avatar_color: user.avatar_color,
      },
    });

    response.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: rememberMe ? 60 * 60 * 24 * 365 : 60 * 60 * 24,
    });

    return response;
  } catch {
    return NextResponse.json({ error: "خطا در ورود به سیستم." }, { status: 500 });
  }
}
