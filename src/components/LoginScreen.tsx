"use client";

import React, { useEffect, useState } from "react";
import { Trees, Lock, User, ArrowLeft, Sparkles, Check } from "lucide-react";

const SAVED_CREDS_KEY = "soltani_saved_credentials";

interface QuickAccount {
  id: number;
  name: string;
  username: string;
  role: "admin" | "worker";
  specialty: string;
  avatar_color: string;
}

interface LoginScreenProps {
  quickAccounts: QuickAccount[];
  onLoginSuccess: () => void;
}

export default function LoginScreen({ quickAccounts, onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SAVED_CREDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.username) setUsername(parsed.username);
        if (parsed.pin) setPin(parsed.pin);
        setRememberMe(true);
      }
    } catch {
      // ignore
    }
  }, []);

  async function submitLogin(u: string, p: string, remember: boolean = rememberMe) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u, pin: p, rememberMe: remember }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "خطا در ورود");
        return;
      }
      try {
        if (remember) {
          localStorage.setItem(SAVED_CREDS_KEY, JSON.stringify({ username: u, pin: p }));
        } else {
          localStorage.removeItem(SAVED_CREDS_KEY);
        }
      } catch {
        // ignore
      }
      onLoginSuccess();
    } catch {
      setError("خطا در برقراری ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin(username, pin);
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-emerald-950 via-emerald-900 to-stone-900 text-stone-100">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-emerald-950 shadow-lg shadow-amber-500/20 mb-1">
            <Trees className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">املاک سلطانی</h1>
          <p className="text-sm text-emerald-200/90">
            سامانه هوشمند مدیریت تیم باغ، ویلا و باغچه شهریار
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white text-stone-900 rounded-3xl p-6 shadow-2xl border border-white/10">
          <h2 className="text-lg font-bold mb-1">ورود به حساب کاربری</h2>
          <p className="text-xs text-stone-500 mb-5">
            نام کاربری و رمز ۴ رقمی خود را وارد کنید
          </p>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                نام کاربری
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  dir="ltr"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="مثلاً amir یا admin"
                  className="w-full pr-10 pl-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm text-left"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                رمز ورود (PIN)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  dir="ltr"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••"
                  className="w-full pr-10 pl-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm text-left tracking-widest"
                  required
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRememberMe((v) => !v)}
              className="flex items-center gap-2.5 text-xs font-semibold text-stone-700 select-none"
            >
              <span
                className={`w-5 h-5 rounded-lg flex items-center justify-center border transition ${
                  rememberMe
                    ? "bg-emerald-700 border-emerald-700 text-white"
                    : "bg-stone-50 border-stone-300 text-transparent"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
              </span>
              <span>مرا به خاطر بسپار (ذخیره رمز و ماندگار بودن ورود)</span>
            </button>

            {error && (
              <div className="text-xs font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-md shadow-emerald-700/20 disabled:opacity-60"
            >
              <span>{loading ? "در حال ورود..." : "ورود به سامانه"}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Access */}
          {quickAccounts.length > 0 && (
            <div className="mt-6 pt-5 border-t border-stone-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-500 mb-3">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>ورود سریع نمونه (رمز پیش‌فرض: ۱۲۳۴)</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {quickAccounts.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setUsername(acc.username);
                      setPin("1234");
                      submitLogin(acc.username, "1234");
                    }}
                    className="flex items-center gap-2 p-2 rounded-xl border border-stone-200 hover:border-emerald-500 hover:bg-emerald-50/60 transition text-right"
                  >
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                      style={{ backgroundColor: acc.avatar_color }}
                    >
                      {acc.name.slice(0, 1)}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-800 truncate">{acc.name}</div>
                      <div className="text-[10px] text-stone-500 truncate">
                        {acc.role === "admin" ? "مدیریت" : "مشاور"}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
