"use client";

import React, { useEffect, useState } from "react";
import { Sun, Moon, CheckCircle2, Clock, TrendingUp, Users } from "lucide-react";
import { formatJalaliFull, getTehranDateISO, toPersianDigits } from "@/lib/jalali";
import { ReportRow } from "./CalendarReportsView";

interface LeaderboardEntry {
  id: number;
  name: string;
  specialty: string;
  avatar_color: string;
  totalPoints: number;
  avgEfficiency: number;
  streak: number;
  todayStatus: "complete" | "morning_only" | "none";
}

interface AdminDashboardViewProps {
  adminName: string;
  onInspectWorker: (userId: number) => void;
}

export default function AdminDashboardView({
  adminName,
  onInspectWorker,
}: AdminDashboardViewProps) {
  const todayIso = getTehranDateISO();
  const [workers, setWorkers] = useState<LeaderboardEntry[]>([]);
  const [todayReports, setTodayReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [lbRes, repRes] = await Promise.all([
          fetch("/api/leaderboard"),
          fetch(`/api/reports?date=${todayIso}`),
        ]);
        const lbData = await lbRes.json();
        const repData = await repRes.json();
        setWorkers(lbData.leaderboard || []);
        setTodayReports(repData.reports || []);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [todayIso]);

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-28 bg-stone-200 rounded-3xl" />
        <div className="h-56 bg-stone-200 rounded-3xl" />
      </div>
    );
  }

  const morningCount = todayReports.filter((r) => r.morning_submitted_at).length;
  const nightCount = todayReports.filter((r) => r.night_submitted_at).length;
  const avgEff =
    workers.length > 0
      ? (workers.reduce((s, w) => s + w.avgEfficiency, 0) / workers.length).toFixed(1)
      : "0";

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <div className="bg-gradient-to-l from-stone-900 via-emerald-950 to-emerald-900 text-white rounded-3xl p-5 shadow-lg">
        <p className="text-xs text-amber-300 font-bold">پنل مدیریت املاک سلطانی شهریار</p>
        <h2 className="text-lg font-extrabold mt-0.5">خوش آمدید، {adminName}</h2>
        <p className="text-xs text-emerald-200 mt-1">{formatJalaliFull(todayIso)}</p>

        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="bg-white/10 rounded-2xl p-3 text-center">
            <div className="text-lg font-black text-amber-300">
              {toPersianDigits(morningCount)}/{toPersianDigits(workers.length)}
            </div>
            <div className="text-[11px] text-stone-200 mt-0.5">برنامه صبح امروز</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-3 text-center">
            <div className="text-lg font-black text-emerald-300">
              {toPersianDigits(nightCount)}/{toPersianDigits(workers.length)}
            </div>
            <div className="text-[11px] text-stone-200 mt-0.5">گزارش شب امروز</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-3 text-center">
            <div className="text-lg font-black text-sky-300">{toPersianDigits(avgEff)}</div>
            <div className="text-[11px] text-stone-200 mt-0.5">میانگین بهره‌وری</div>
          </div>
        </div>
      </div>

      {/* Today's Workers Status */}
      <div className="bg-white rounded-3xl p-4 shadow-sm border border-stone-200/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
            <Users className="w-4 h-4 text-emerald-700" />
            <span>وضعیت امروز مشاوران</span>
          </div>
          <span className="text-[11px] text-stone-500">برای مشاهده گزارش کلیک کنید</span>
        </div>

        <div className="space-y-2.5">
          {workers.map((w) => {
            const rep = todayReports.find((r) => r.user_id === w.id);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onInspectWorker(w.id)}
                className="w-full text-right bg-stone-50 hover:bg-emerald-50/60 border border-stone-200/80 rounded-2xl p-3.5 transition flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0"
                    style={{ backgroundColor: w.avatar_color }}
                  >
                    {w.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-stone-900 truncate">{w.name}</div>
                    <div className="text-[11px] text-stone-500 truncate">
                      {rep?.main_goal ? `هدف امروز: ${rep.main_goal}` : w.specialty}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  {w.todayStatus === "complete" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      کامل
                    </span>
                  ) : w.todayStatus === "morning_only" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                      <Sun className="w-3.5 h-3.5" />
                      برنامه صبح
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-200 text-stone-600 text-[11px] font-bold">
                      <Clock className="w-3.5 h-3.5" />
                      ثبت‌نشده
                    </span>
                  )}

                  {rep?.entering_time && (
                    <span className="text-[10px] text-stone-500">
                      ورود {toPersianDigits(rep.entering_time)}
                      {rep.exiting_time ? ` • خروج ${toPersianDigits(rep.exiting_time)}` : ""}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Today's Submitted Summaries */}
      {todayReports.length > 0 && (
        <div className="bg-white rounded-3xl p-4 shadow-sm border border-stone-200/80 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-stone-900">
            <TrendingUp className="w-4 h-4 text-amber-600" />
            <span>خلاصه گزارش‌های ثبت‌شده امروز</span>
          </div>
          {todayReports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-stone-200/80 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-stone-900">{r.user_name}</span>
                <div className="flex items-center gap-1.5 text-[11px]">
                  {r.morning_submitted_at && (
                    <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg flex items-center gap-1">
                      <Sun className="w-3 h-3" /> صبح
                    </span>
                  )}
                  {r.night_submitted_at && (
                    <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg flex items-center gap-1">
                      <Moon className="w-3 h-3" /> شب
                    </span>
                  )}
                </div>
              </div>
              {r.main_goal && <p className="text-xs text-stone-700">🎯 {r.main_goal}</p>}
              {r.day_summary && <p className="text-xs text-stone-600 bg-stone-50 p-2 rounded-xl">{r.day_summary}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

