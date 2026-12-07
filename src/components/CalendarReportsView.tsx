"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronRight, ChevronLeft, Calendar as CalendarIcon, CheckCircle2, Circle, Clock } from "lucide-react";
import {
  buildJalaliMonthGrid,
  formatJalaliFull,
  getTehranDateISO,
  isoToJalali,
  jalaliToIso,
  PERSIAN_MONTHS,
  PERSIAN_WEEKDAYS_SHORT,
  toPersianDigits,
} from "@/lib/jalali";
import { jalaaliMonthLength } from "jalaali-js";
import { ReportTask } from "@/lib/gamification";

export interface ReportRow {
  id: number;
  user_id: number;
  user_name: string;
  specialty?: string;
  avatar_color?: string;
  report_date: string;
  main_goal: string;
  tasks: ReportTask[];
  entering_time: string;
  morning_submitted_at: string;
  day_summary: string;
  tomorrow_plan: string;
  efficiency_score: number | null;
  exiting_time: string;
  night_submitted_at: string;
  points_earned: number;
}

interface WorkerOption {
  id: number;
  name: string;
}

interface CalendarReportsViewProps {
  isAdmin: boolean;
  workers?: WorkerOption[];
  initialUserId?: string;
}

export default function CalendarReportsView({
  isAdmin,
  workers = [],
  initialUserId = "all",
}: CalendarReportsViewProps) {
  const todayIso = getTehranDateISO();
  const todayJalali = isoToJalali(todayIso);

  const [jy, setJy] = useState(todayJalali.jy);
  const [jm, setJm] = useState(todayJalali.jm);
  const [selectedIso, setSelectedIso] = useState(todayIso);
  const [selectedUserId, setSelectedUserId] = useState(isAdmin ? initialUserId : "self");
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  const monthStartIso = useMemo(() => jalaliToIso(jy, jm, 1), [jy, jm]);
  const monthEndIso = useMemo(
    () => jalaliToIso(jy, jm, jalaaliMonthLength(jy, jm)),
    [jy, jm]
  );

  useEffect(() => {
    async function loadMonth() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          start: monthStartIso,
          end: monthEndIso,
        });
        if (isAdmin && selectedUserId !== "all") {
          params.set("userId", selectedUserId);
        }
        const res = await fetch(`/api/reports?${params.toString()}`);
        const data = await res.json();
        setReports(data.reports || []);
      } finally {
        setLoading(false);
      }
    }
    loadMonth();
  }, [monthStartIso, monthEndIso, isAdmin, selectedUserId]);

  const { leadingEmpty, days } = useMemo(() => buildJalaliMonthGrid(jy, jm), [jy, jm]);

  const reportsByDate = useMemo(() => {
    const map = new Map<string, ReportRow[]>();
    for (const r of reports) {
      const arr = map.get(r.report_date) || [];
      arr.push(r);
      map.set(r.report_date, arr);
    }
    return map;
  }, [reports]);

  const selectedDayReports = reportsByDate.get(selectedIso) || [];

  function prevMonth() {
    if (jm === 1) {
      setJy((y) => y - 1);
      setJm(12);
    } else {
      setJm((m) => m - 1);
    }
  }

  function nextMonth() {
    if (jm === 12) {
      setJy((y) => y + 1);
      setJm(1);
    } else {
      setJm((m) => m + 1);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header + Filter */}
      <div className="bg-white rounded-3xl p-4 shadow-sm border border-stone-200/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-emerald-700" />
            <h2 className="text-base font-extrabold text-stone-900">تقویم گزارش‌های روزانه</h2>
          </div>

          {isAdmin && workers.length > 0 && (
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 text-xs font-bold text-stone-800 focus:outline-none focus:border-emerald-600"
            >
              <option value="all">همه مشاوران</option>
              {workers.map((w) => (
                <option key={w.id} value={String(w.id)}>
                  {w.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between bg-stone-50 rounded-2xl px-3 py-2">
          <button
            type="button"
            onClick={prevMonth}
            className="p-2 rounded-xl hover:bg-white text-stone-700 transition"
            aria-label="ماه قبل"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-sm font-extrabold text-stone-800">
            {PERSIAN_MONTHS[jm - 1]} {toPersianDigits(jy)}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            className="p-2 rounded-xl hover:bg-white text-stone-700 transition"
            aria-label="ماه بعد"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Weekdays Header */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {PERSIAN_WEEKDAYS_SHORT.map((wd) => (
            <div key={wd} className="text-[11px] font-bold text-stone-400 py-1">
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: leadingEmpty }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}

          {days.map((cell) => {
            const dayReports = reportsByDate.get(cell.isoDate) || [];
            const hasComplete = dayReports.some((r) => r.night_submitted_at);
            const hasMorning = dayReports.some((r) => r.morning_submitted_at);
            const isSelected = cell.isoDate === selectedIso;

            return (
              <button
                key={cell.isoDate}
                type="button"
                onClick={() => setSelectedIso(cell.isoDate)}
                className={`relative h-11 rounded-xl flex flex-col items-center justify-center text-xs font-bold transition ${
                  isSelected
                    ? "bg-emerald-700 text-white shadow-sm"
                    : cell.isToday
                    ? "bg-amber-50 text-amber-900 border border-amber-300"
                    : "hover:bg-stone-100 text-stone-700"
                }`}
              >
                <span>{toPersianDigits(cell.jd)}</span>
                {dayReports.length > 0 && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      isSelected
                        ? "bg-white"
                        : hasComplete
                        ? "bg-emerald-500"
                        : hasMorning
                        ? "bg-amber-500"
                        : "bg-stone-300"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-stone-500">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            گزارش کامل
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            فقط برنامه صبح
          </span>
        </div>
      </div>

      {/* Selected Day Details */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-stone-800 px-1">
          گزارش‌های {formatJalaliFull(selectedIso)}
        </h3>

        {loading ? (
          <div className="h-32 bg-stone-200 rounded-2xl animate-pulse" />
        ) : selectedDayReports.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 text-center border border-stone-200/80 text-sm text-stone-500">
            برای این تاریخ گزارشی ثبت نشده است.
          </div>
        ) : (
          selectedDayReports.map((r) => (
            <div
              key={r.id}
              className="bg-white rounded-3xl p-4 shadow-sm border border-stone-200/80 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                    style={{ backgroundColor: r.avatar_color || "#059669" }}
                  >
                    {r.user_name.slice(0, 1)}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-stone-900">{r.user_name}</div>
                    <div className="text-[11px] text-stone-500 flex items-center gap-2">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        ورود: {r.entering_time ? toPersianDigits(r.entering_time) : "—"}
                      </span>
                      <span>|</span>
                      <span>خروج: {r.exiting_time ? toPersianDigits(r.exiting_time) : "—"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {typeof r.efficiency_score === "number" && (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-extrabold">
                      بهره‌وری {toPersianDigits(r.efficiency_score)}/۱۰
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 text-xs font-extrabold">
                    +{toPersianDigits(r.points_earned)} امتیاز
                  </span>
                </div>
              </div>

              {r.main_goal && (
                <div className="bg-stone-50 rounded-xl p-3">
                  <div className="text-[11px] font-bold text-stone-500 mb-0.5">هدف اصلی روز</div>
                  <div className="text-sm font-semibold text-stone-800">{r.main_goal}</div>
                </div>
              )}

              {r.tasks && r.tasks.some((t) => t.title) && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-stone-500">کارهای مهم روز</div>
                  {r.tasks
                    .filter((t) => t.title)
                    .map((t, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs bg-stone-50/70 rounded-xl p-2.5">
                        {t.done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className={t.done ? "font-semibold text-stone-800" : "text-stone-600"}>
                            {t.title}
                          </div>
                          {t.note && <div className="text-[11px] text-stone-500 mt-0.5">{t.note}</div>}
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {r.day_summary && (
                <div>
                  <div className="text-[11px] font-bold text-stone-500 mb-0.5">خلاصه گزارش شب</div>
                  <p className="text-xs text-stone-700 leading-relaxed">{r.day_summary}</p>
                </div>
              )}

              {r.tomorrow_plan && (
                <div>
                  <div className="text-[11px] font-bold text-stone-500 mb-0.5">برنامه فردا</div>
                  <p className="text-xs text-stone-700 leading-relaxed">{r.tomorrow_plan}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
