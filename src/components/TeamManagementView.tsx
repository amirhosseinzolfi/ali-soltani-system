"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, Shield, UserCheck, UserX } from "lucide-react";

interface UserRow {
  id: number;
  name: string;
  username: string;
  role: "admin" | "worker";
  phone: string;
  specialty: string;
  avatar_color: string;
  active: number;
}

const AVATAR_COLORS = ["#059669", "#0d9488", "#0284c7", "#7c3aed", "#d97706", "#e11d48"];

export default function TeamManagementView() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("1234");
  const [phone, setPhone] = useState("");
  const [specialty, setSpecialty] = useState("مشاور باغ‌ویلا شهریار");
  const [role, setRole] = useState<"worker" | "admin">("worker");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadUsers() {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const color = AVATAR_COLORS[users.length % AVATAR_COLORS.length];
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          username,
          pin,
          phone,
          specialty,
          role,
          avatar_color: color,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "خطا در ایجاد کاربر");
        return;
      }
      setName("");
      setUsername("");
      setPhone("");
      setPin("1234");
      await loadUsers();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(u: UserRow) {
    await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, active: u.active !== 1 }),
    });
    await loadUsers();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Shield className="w-5 h-5 text-emerald-700" />
        <h2 className="text-base font-extrabold text-stone-900">مدیریت اعضای تیم املاک</h2>
      </div>

      {/* Add User Form */}
      <form
        onSubmit={handleAddUser}
        className="bg-white rounded-3xl p-4 shadow-sm border border-stone-200/80 space-y-3"
      >
        <div className="flex items-center gap-1.5 text-sm font-extrabold text-stone-800">
          <UserPlus className="w-4 h-4 text-emerald-600" />
          <span>افزودن مشاور یا مدیر جدید</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="نام و نام خانوادگی"
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs"
            required
          />
          <input
            type="text"
            dir="ltr"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="نام کاربری انگلیسی (مثلاً ali)"
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-left"
            required
          />
          <input
            type="text"
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="شماره موبایل (0912...)"
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-left"
          />
          <input
            type="text"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            placeholder="حوزه تخصص (مثلاً باغ‌ویلا کردزار)"
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs"
          />
          <input
            type="text"
            dir="ltr"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="رمز ورود (مثلاً 1234)"
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs text-left"
            required
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "worker" | "admin")}
            className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs font-bold"
          >
            <option value="worker">دسترسی مشاور (گزارش روزانه)</option>
            <option value="admin">دسترسی مدیریت (ادمین)</option>
          </select>
        </div>

        {error && (
          <div className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{error}</div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition"
        >
          {saving ? "در حال ثبت..." : "افزودن عضو جدید"}
        </button>
      </form>

      {/* Users List */}
      {loading ? (
        <div className="h-40 bg-stone-200 rounded-3xl animate-pulse" />
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="bg-white rounded-2xl p-3.5 shadow-sm border border-stone-200/80 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                  style={{ backgroundColor: u.avatar_color }}
                >
                  {u.name.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold text-stone-900 truncate">{u.name}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        u.role === "admin"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {u.role === "admin" ? "مدیریت" : "مشاور"}
                    </span>
                  </div>
                  <div className="text-[11px] text-stone-500 truncate">
                    @{u.username} • {u.specialty}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleActive(u)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition ${
                  u.active === 1
                    ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                }`}
              >
                {u.active === 1 ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>فعال</span>
                  </>
                ) : (
                  <>
                    <UserX className="w-3.5 h-3.5" />
                    <span>غیرفعال</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
