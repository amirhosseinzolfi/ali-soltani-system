"use client";

import React, { useEffect, useState } from "react";
import { Trophy, Flame, Award, PlusCircle, Sparkles } from "lucide-react";
import { BADGES } from "@/lib/gamification";
import { toPersianDigits } from "@/lib/jalali";

interface LeaderboardEntry {
  id: number;
  name: string;
  username: string;
  specialty: string;
  avatar_color: string;
  totalPoints: number;
  reportPoints: number;
  bonusPoints: number;
  reportsCount: number;
  nightReportsCount: number;
  tasksDone: number;
  avgEfficiency: number;
  streak: number;
  level: {
    level: number;
    title: string;
    color: string;
    badgeEmoji: string;
  };
  badges: string[];
  todayStatus: "complete" | "morning_only" | "none";
}

interface BonusEvent {
  id: number;
  points: number;
  reason: string;
  category: string;
  user_name: string;
  avatar_color: string;
}

interface LeaderboardViewProps {
  isAdmin: boolean;
  currentUserId: number;
}

export default function LeaderboardView({ isAdmin, currentUserId }: LeaderboardViewProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [recentBonuses, setRecentBonuses] = useState<BonusEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin bonus form
  const [bonusUserId, setBonusUserId] = useState("");
  const [bonusPoints, setBonusPoints] = useState("25");
  const [bonusReason, setBonusReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadLeaderboard() {
    setLoading(true);
    try {
      const res = await fetch("/api/leaderboard");
      const data = await res.json();
      setEntries(data.leaderboard || []);
      setRecentBonuses(data.recentBonuses || []);
      if (!bonusUserId && data.leaderboard?.length > 0) {
        setBonusUserId(String(data.leaderboard[0].id));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLeaderboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleGiveBonus(e: React.FormEvent) {
    e.preventDefault();
    if (!bonusUserId || !bonusReason.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: Number(bonusUserId),
          points: Number(bonusPoints),
          reason: bonusReason.trim(),
          category: "bonus",
        }),
      });
      if (res.ok) {
        setBonusReason("");
        await loadLeaderboard();
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-36 bg-stone-200 rounded-3xl" />
        <div className="h-64 bg-stone-200 rounded-3xl" />
      </div>
    );
  }

  const top3 = entries.slice(0, 3);

  return (
    <div className="space-y-4">
      {/* Podium Banner */}
      <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-emerald-900 text-white rounded-3xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-200" />
            <div>
              <h2 className="text-base font-extrabold">جدول رتبه‌بندی مشاوران</h2>
              <p className="text-[11px] text-amber-100/90">
                بر اساس گزارش روزانه، بهره‌وری، استریک و امتیاز ویژه
              </p>
            </div>
          </div>
        </div>

        {/* Top 3 Cards */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          {top3.map((w, idx) => {
            const medals = ["🥇", "🥈", "🥉"];
            return (
              <div
                key={w.id}
                className={`rounded-2xl p-3 text-center backdrop-blur-sm border ${
                  idx === 0
                    ? "bg-white/25 border-amber-200/60"
                    : "bg-white/15 border-white/15"
                }`}
              >
                <div className="text-xl mb-1">{medals[idx]}</div>
                <div
                  className="w-10 h-10 rounded-full mx-auto flex items-center justify-center text-white font-bold text-sm border-2 border-white/60 mb-1.5"
                  style={{ backgroundColor: w.avatar_color }}
                >
                  {w.name.slice(0, 1)}
                </div>
                <div className="text-xs font-extrabold truncate">{w.name}</div>
                <div className="text-[10px] text-amber-100 mt-0.5">{w.level.title}</div>
                <div className="mt-2 inline-block bg-black/25 px-2.5 py-0.5 rounded-full text-xs font-black">
                  {toPersianDigits(w.totalPoints)} امتیاز
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Admin Bonus Award Form */}
      {isAdmin && entries.length > 0 && (
        <form
          onSubmit={handleGiveBonus}
          className="bg-white rounded-3xl p-4 shadow-sm border border-amber-200/80 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
            <PlusCircle className="w-4 h-4 text-amber-600" />
            <span>ثبت امتیاز تشویقی ویژه (مدیریت)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={bonusUserId}
              onChange={(e) => setBonusUserId(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs font-bold"
            >
              {entries.map((w) => (
                <option key={w.id} value={String(w.id)}>
                  {w.name}
                </option>
              ))}
            </select>
            <select
              value={bonusPoints}
              onChange={(e) => setBonusPoints(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs font-bold"
            >
              <option value="15">+۱۵ امتیاز (بازدید موفق)</option>
              <option value="25">+۲۵ امتیاز (فایل باغ‌ویلا جدید)</option>
              <option value="50">+۵۰ امتیاز (بستن قرارداد)</option>
              <option value="100">+۱۰۰ امتیاز (قهرمان هفته)</option>
            </select>
            <input
              type="text"
              value={bonusReason}
              onChange={(e) => setBonusReason(e.target.value)}
              placeholder="دلیل امتیاز (مثلاً فایل کردزار)..."
              className="px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs"
              required
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition"
          >
            {submitting ? "در حال ثبت..." : "اعطای امتیاز تشویقی"}
          </button>
        </form>
      )}

      {/* Full Leaderboard List */}
      <div className="space-y-2.5">
        {entries.map((w, idx) => {
          const isMe = w.id === currentUserId;
          return (
            <div
              key={w.id}
              className={`bg-white rounded-2xl p-4 shadow-sm border transition ${
                isMe ? "border-emerald-500 ring-2 ring-emerald-500/15" : "border-stone-200/80"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-xl bg-stone-100 text-stone-700 font-black text-xs flex items-center justify-center shrink-0">
                    {toPersianDigits(idx + 1)}
                  </span>
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ backgroundColor: w.avatar_color }}
                  >
                    {w.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-extrabold text-stone-900 truncate">
                        {w.name}
                      </span>
                      {isMe && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                          شما
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${w.level.color}`}>
                        {w.level.badgeEmoji} {w.level.title}
                      </span>
                      {w.streak > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 font-bold flex items-center gap-0.5">
                          <Flame className="w-3 h-3 text-orange-500" />
                          {toPersianDigits(w.streak)} روز استریک
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-left shrink-0">
                  <div className="text-base font-black text-emerald-700">
                    {toPersianDigits(w.totalPoints)}
                  </div>
                  <div className="text-[10px] text-stone-500">امتیاز کل</div>
                </div>
              </div>

              {/* Metrics Row */}
              <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-stone-100 text-center">
                <div>
                  <div className="text-xs font-extrabold text-stone-800">
                    {toPersianDigits(w.avgEfficiency)} / ۱۰
                  </div>
                  <div className="text-[10px] text-stone-500">میانگین بهره‌وری</div>
                </div>
                <div>
                  <div className="text-xs font-extrabold text-stone-800">
                    {toPersianDigits(w.tasksDone)}
                  </div>
                  <div className="text-[10px] text-stone-500">کار انجام‌شده</div>
                </div>
                <div>
                  <div className="text-xs font-extrabold text-stone-800">
                    {toPersianDigits(w.nightReportsCount)}
                  </div>
                  <div className="text-[10px] text-stone-500">گزارش کامل</div>
                </div>
              </div>

              {/* Earned Badges */}
              {w.badges.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {w.badges.map((bid) => {
                    const def = BADGES.find((b) => b.id === bid);
                    if (!def) return null;
                    return (
                      <span
                        key={bid}
                        title={def.description}
                        className="text-[10px] bg-stone-100 text-stone-700 px-2 py-0.5 rounded-lg font-medium"
                      >
                        {def.emoji} {def.title}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Recent Bonus Events */}
      {recentBonuses.length > 0 && (
        <div className="bg-white rounded-3xl p-4 shadow-sm border border-stone-200/80 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-stone-700">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>آخرین امتیازهای تشویقی ثبت‌شده</span>
          </div>
          {recentBonuses.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between gap-2 text-xs bg-stone-50 rounded-xl px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="font-bold text-stone-800 shrink-0">{b.user_name}:</span>
                <span className="text-stone-600 truncate">{b.reason}</span>
              </div>
              <span className="font-extrabold text-emerald-700 shrink-0">
                +{toPersianDigits(b.points)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
