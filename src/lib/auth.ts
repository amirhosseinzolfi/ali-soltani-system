import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";

const SESSION_COOKIE = "soltani_session";
const SECRET = process.env.SESSION_SECRET || "amlak-soltani-shahriar-secret-2026";

export interface AuthUser {
  id: number;
  name: string;
  username: string;
  role: "admin" | "worker";
  phone: string;
  specialty: string;
  avatar_color: string;
  active: number;
}

export function signSessionToken(userId: number): string {
  const payload = `${userId}.${Date.now()}`;
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userIdStr, tsStr, sig] = parts;
  const payload = `${userIdStr}.${tsStr}`;
  const expected = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  const userId = Number(userIdStr);
  return Number.isFinite(userId) ? userId : null;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const userId = verifySessionToken(token);
  if (!userId) return null;

  const db = getDb();
  const user = db
    .prepare(
      "SELECT id, name, username, role, phone, specialty, avatar_color, active FROM users WHERE id = ? AND active = 1"
    )
    .get(userId) as AuthUser | undefined;

  return user ?? null;
}

export function getSessionCookieName(): string {
  return SESSION_COOKIE;
}

