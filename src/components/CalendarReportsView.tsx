"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Calendar as CalendarIcon,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Award,
  Check,
  Plus,
  Trash2,
  StickyNote,
} from "lucide-react";
import {
  addDaysISO,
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

interface CalendarItemRow {
  id: number;
  user_id: number;
  user_name?: string;
  item_date: string;
  kind: "task" | "note";
  content: string;
  done: number;
}

interface WorkerOption {
  id: number;
  name: string;
}

interface CalendarReportsViewProps {
  isAdmin: boolean;
  currentUserId?: number;
  workers?: WorkerOption[];
  initialUserId?: string;
}

export default function CalendarReportsView({
  isAdmin,
  currentUserId,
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
  const [calendarItems, setCalendarItems] = useState<CalendarItemRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Add task/note form for selected day
  const [newKind, setNewKind] = useState<"task" | "note">("task");
  const [newContent, setNewContent] = useState("");
  const [addingItem, setAddingItem] = useState(false);

  const monthStartIso = useMemo(() => jalaliToIso(jy, jm, 1), [jy, jm]);
  const monthEndIso = useMemo(
    () => jalaliToIso(jy, jm, jalaaliMonthLength(jy, jm)),
    [jy, jm]
  );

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
      const [repRes, itemRes] = await Promise.all([
        fetch(`/api/reports?${params.toString()}`),
        fetch(`/api/calendar-items?${params.toString()}`),
      ]);
      const repData = await repRes.json();
      const itemData = await itemRes.json();
      setReports(repData.reports || []);
      setCalendarItems(itemData.items || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMonth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthStartIso, monthEndIso, isAdmin, selectedUserId]);

  async function handleAddCalendarItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newContent.trim()) return;
    setAddingItem(true);
    try {
      const res = await fetch("/api/calendar-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_date: selectedIso,
          kind: newKind,
          content: newContent.trim(),
        }),
      });
      if (res.ok) {
        setNewContent("");
        await loadMonth();
      }
    } finally {
      setAddingItem(false);
    }
  }

  async function toggleCalendarItem(item: CalendarItemRow) {
    await fetch("/api/calendar-items", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, done: item.done !== 1 }),
    });
    setCalendarItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, done: item.done === 1 ? 0 : 1 } : it))
    );
  }

  async function deleteCalendarItem(id: number) {
    const res = await fetch(`/api/calendar-items?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setCalendarItems((prev) => prev.filter((it) => it.id !== id));
    }
  }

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

  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItemRow[]>();
    for (const item of calendarItems) {
      const arr = map.get(item.item_date) || [];
      arr.push(item);
      map.set(item.item_date, arr);
    }
    return map;
  }, [calendarItems]);

  const selectedDayReports = reportsByDate.get(selectedIso) || [];
  const selectedDayItems = itemsByDate.get(selectedIso) || [];

  // Monthly habit, streak & score summary
  const monthStats = useMemo(() => {
    const completeDays = new Set<string>();
    let totalPoints = 0;
    let effSum = 0;
    let effCount = 0;

    for (const r of reports) {
      totalPoints += r.points_earned || 0;
      if (r.night_submitted_at) completeDays.add(r.report_date);
      if (typeof r.efficiency_score === "number") {
        effSum += r.efficiency_score;
        effCount += 1;
      }
    }

    // Streak calculation within loaded reports
    const activeDates = new Set(
      reports
        .filter((r) => r.morning_submitted_at || r.night_submitted_at)
        .map((r) => r.report_date)
    );
    let streak = 0;
    let cursor = activeDates.has(todayIso) ? todayIso : addDaysISO(todayIso, -1);
    while (activeDates.has(cursor)) {
      streak += 1;
      cursor = addDaysISO(cursor, -1);
    }

    return {
      completeCount: completeDays.size,
      totalPoints,
      avgEff: effCount > 0 ? (effSum / effCount).toFixed(1) : "—",
      streak,
    };
  }, [reports, todayIso]);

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
      {/* Habit, Streak & Score Summary Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white rounded-2xl p-3 border border-orange-200/80 shadow-xs text-center">
          <div className="flex items-center justify-center gap-1 text-orange-600 text-[11px] font-bold">
            <Flame className="w-3.5 h-3.5" />
            <span>استریک</span>
          </div>
          <div className="text-base font-black text-stone-900 mt-0.5">
            {toPersianDigits(monthStats.streak)} روز
          </div>
        </div>
        <div className="bg-white rounded-2xl p-3 border border-emerald-200/80 shadow-xs text-center">
          <div className="flex items-center justify-center gap-1 text-emerald-700 text-[11px] font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>روز کامل</span>
          </div>
          <div className="text-base font-black text-stone-900 mt-0.5">
            {toPersianDigits(monthStats.completeCount)} روز
          </div>
        </div>
        <div className="bg-white rounded-2xl p-3 border border-amber-200/80 shadow-xs text-center">
          <div className="flex items-center justify-center gap-1 text-amber-600 text-[11px] font-bold">
            <Award className="w-3.5 h-3.5" />
            <span>امتیاز ماه</span>
          </div>
          <div className="text-base font-black text-stone-900 mt-0.5">
            {toPersianDigits(monthStats.totalPoints)}
          </div>
        </div>
      </div>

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
            const dayItems = itemsByDate.get(cell.isoDate) || [];
            const hasComplete = dayReports.some((r) => r.night_submitted_at);
            const hasMorning = dayReports.some((r) => r.morning_submitted_at);
            const hasItems = dayItems.length > 0;
            const isSelected = cell.isoDate === selectedIso;

            return (
              <button
                key={cell.isoDate}
                type="button"
                onClick={() => setSelectedIso(cell.isoDate)}
                className={`relative h-12 rounded-xl flex flex-col items-center justify-center text-xs font-bold transition ${
                  isSelected
                    ? "bg-emerald-700 text-white shadow-sm"
                    : hasComplete
                    ? "bg-emerald-50 text-emerald-900 border border-emerald-200/80"
                    : hasMorning
                    ? "bg-amber-50 text-amber-900 border border-amber-200/80"
                    : hasItems
                    ? "bg-sky-50 text-sky-900 border border-sky-200/80"
                    : cell.isToday
                    ? "bg-stone-100 text-stone-900 border border-stone-300"
                    : "hover:bg-stone-100 text-stone-700"
                }`}
              >
                <span>{toPersianDigits(cell.jd)}</span>
                <div className="flex items-center gap-0.5 mt-0.5">
                  {hasComplete ? (
                    <Check
                      className={`w-3 h-3 ${
                        isSelected ? "text-emerald-200" : "text-emerald-600"
                      }`}
                    />
                  ) : hasMorning ? (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? "bg-white" : "bg-amber-500"
                      }`}
                    />
                  ) : null}
                  {hasItems && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? "bg-sky-200" : "bg-sky-500"
                      }`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] text-stone-500">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            گزارش کامل
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            فقط برنامه صبح
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-500" />
            یادداشت / کار
          </span>
        </div>
      </div>

      {/* Selected Day Tasks & Notes (Past or Future) */}
      <div className="bg-white rounded-3xl p-4 shadow-sm border border-stone-200/80 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-stone-900">
            <StickyNote className="w-4 h-4 text-sky-600" />
            <span>کارها و یادداشت‌های {formatJalaliFull(selectedIso)}</span>
          </div>
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setNewKind("task")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                newKind === "task" ? "bg-white text-emerald-800 shadow-xs" : "text-stone-500"
              }`}
            >
              کار
            </button>
            <button
              type="button"
              onClick={() => setNewKind("note")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                newKind === "note" ? "bg-white text-sky-800 shadow-xs" : "text-stone-500"
              }`}
            >
              یادداشت
            </button>
          </div>
        </div>

        <form onSubmit={handleAddCalendarItem} className="flex items-center gap-2">
          <input
            type="text"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder={
              newKind === "task"
                ? "افزودن کار برای این روز (مثلاً بازدید باغ کردزار)..."
                : "افزودن یادداشت برای این روز..."
            }
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-xs"
          />
          <button
            type="submit"
            disabled={addingItem || !newContent.trim()}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 shrink-0 transition"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن</span>
          </button>
        </form>

        {selectedDayItems.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {selectedDayItems.map((item) => {
              const canModify = !currentUserId || item.user_id === currentUserId || isAdmin;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 border text-xs ${
                    item.kind === "note"
                      ? "bg-sky-50/60 border-sky-200/70"
                      : item.done === 1
                      ? "bg-emerald-50/50 border-emerald-200/70"
                      : "bg-stone-50 border-stone-200/70"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {item.kind === "task" ? (
                      <button
                        type="button"
                        disabled={!canModify}
                        onClick={() => toggleCalendarItem(item)}
                        className="shrink-0"
                        aria-label="تغییر وضعیت کار"
                      >
                        {item.done === 1 ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Circle className="w-4 h-4 text-stone-400" />
                        )}
                      </button>
                    ) : (
                      <StickyNote className="w-4 h-4 text-sky-600 shrink-0" />
                    )}
                    <span
                      className={`truncate ${
                        item.kind === "task" && item.done === 1
                          ? "line-through text-stone-400"
                          : "text-stone-800 font-medium"
                      }`}
                    >
                      {item.content}
                    </span>
                    {isAdmin && item.user_name && (
                      <span className="text-[10px] text-stone-400 shrink-0">
                        ({item.user_name})
                      </span>
                    )}
                  </div>

                  {canModify && (
                    <button
                      type="button"
                      onClick={() => deleteCalendarItem(item.id)}
                      className="p-1 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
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
