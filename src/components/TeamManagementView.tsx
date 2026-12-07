"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, Shield, UserCheck, UserX, Pencil, Trash2, X, Check } from "lucide-react";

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

  // Edit & Delete states
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editSpecialty, setEditSpecialty] = useState("");
  const [editRole, setEditRole] = useState<"worker" | "admin">("worker");
  const [editPin, setEditPin] = useState("");
  const [editError, setEditError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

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

  function startEdit(u: UserRow) {
    setEditingUser(u);
    setEditName(u.name);
    setEditUsername(u.username);
    setEditPhone(u.phone || "");
    setEditSpecialty(u.specialty || "");
    setEditRole(u.role);
    setEditPin("");
    setEditError("");
    setConfirmDeleteId(null);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setEditError("");
    setSaving(true);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingUser.id,
          name: editName,
          username: editUsername,
          phone: editPhone,
          specialty: editSpecialty,
          role: editRole,
          pin: editPin || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || "خطا در ویرایش کاربر");
        return;
      }
      setEditingUser(null);
      await loadUsers();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteUser(id: number) {
    setSaving(true);
    try {
      const res = await fetch(`/api/users?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setConfirmDeleteId(null);
        await loadUsers();
      }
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

      {/* Edit User Card */}
      {editingUser && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-amber-50/70 rounded-3xl p-4 shadow-sm border border-amber-300 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-amber-950">
              <Pencil className="w-4 h-4 text-amber-700" />
              <span>ویرایش اطلاعات: {editingUser.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="p-1.5 rounded-lg hover:bg-amber-100 text-stone-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="نام و نام خانوادگی"
              className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs"
              required
            />
            <input
              type="text"
              dir="ltr"
              value={editUsername}
              onChange={(e) => setEditUsername(e.target.value)}
              placeholder="نام کاربری"
              className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs text-left"
              required
            />
            <input
              type="text"
              dir="ltr"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              placeholder="شماره موبایل"
              className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs text-left"
            />
            <input
              type="text"
              value={editSpecialty}
              onChange={(e) => setEditSpecialty(e.target.value)}
              placeholder="حوزه تخصص"
              className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs"
            />
            <input
              type="text"
              dir="ltr"
              value={editPin}
              onChange={(e) => setEditPin(e.target.value)}
              placeholder="رمز جدید (اختیاری - خالی = بدون تغییر)"
              className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs text-left"
            />
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as "worker" | "admin")}
              className="px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-xs font-bold"
            >
              <option value="worker">دسترسی مشاور</option>
              <option value="admin">دسترسی مدیریت</option>
            </select>
          </div>

          {editError && (
            <div className="text-xs text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">{editError}</div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>ذخیره تغییرات</span>
            </button>
            <button
              type="button"
              onClick={() => setEditingUser(null)}
              className="px-4 py-2 rounded-xl bg-white border border-stone-200 text-stone-700 font-bold text-xs"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      {/* Users List */}
      {loading ? (
        <div className="h-40 bg-stone-200 rounded-3xl animate-pulse" />
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="bg-white rounded-2xl p-3.5 shadow-sm border border-stone-200/80 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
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

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(u)}
                    title="ویرایش کاربر"
                    className="p-2 rounded-xl bg-stone-100 hover:bg-amber-100 text-stone-600 hover:text-amber-800 transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(confirmDeleteId === u.id ? null : u.id)}
                    title="حذف کاربر"
                    className="p-2 rounded-xl bg-stone-100 hover:bg-rose-100 text-stone-600 hover:text-rose-700 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(u)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition ${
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
              </div>

              {confirmDeleteId === u.id && (
                <div className="flex items-center justify-between gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  <span className="text-xs font-bold text-rose-800">
                    آیا از حذف «{u.name}» و تمام گزارش‌هایش مطمئن هستید؟
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDeleteUser(u.id)}
                      className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                    >
                      بله، حذف شود
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-600 text-xs font-bold"
                    >
                      انصراف
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
