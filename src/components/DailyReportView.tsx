"use client";

import React, { useEffect, useState } from "react";
import {
  Sun,
  Moon,
  Clock,
  CheckCircle2,
  Circle,
  Sparkles,
  Target,
  Save,
  Award,
  Plus,
  X,
  Flame,
  PartyPopper,
  StickyNote,
} from "lucide-react";
import { formatJalaliFull, getTehranDateISO, getTehranTimeHHMM, toPersianDigits } from "@/lib/jalali";
import { ReportTask } from "@/lib/gamification";

interface DailyReportViewProps {
  userName: string;
  onReportSaved?: () => void;
}

const DEFAULT_TASKS: ReportTask[] = [
  { id: "1", title: "", done: false, note: "" },
  { id: "2", title: "", done: false, note: "" },
  { id: "3", title: "", done: false, note: "" },
];

export default function DailyReportView({ userName, onReportSaved }: DailyReportViewProps) {
  const todayIso = getTehranDateISO();
  const [activeMode, setActiveMode] = useState<"morning" | "night">("morning");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Celebration popup state
  const [popup, setPopup] = useState<{
    title: string;
    subtitle: string;
    points: number;
    streak: number;
  } | null>(null);

  // Morning fields
  const [mainGoal, setMainGoal] = useState("");
  const [tasks, setTasks] = useState<ReportTask[]>(DEFAULT_TASKS);
  const [enteringTime, setEnteringTime] = useState("");
  const [morningSubmitted, setMorningSubmitted] = useState(false);

  // Night fields
  const [daySummary, setDaySummary] = useState("");
  const [tomorrowPlan, setTomorrowPlan] = useState("");
  const [efficiencyScore, setEfficiencyScore] = useState<number>(8);
  const [exitingTime, setExitingTime] = useState("");
  const [nightSubmitted, setNightSubmitted] = useState(false);

  const [pointsEarned, setPointsEarned] = useState(0);
  const [todayCalendarNotes, setTodayCalendarNotes] = useState<
    Array<{ id: number; content: string }>
  >([]);

  useEffect(() => {
    async function loadToday() {
      setLoading(true);
      try {
        const [repRes, calRes] = await Promise.all([
          fetch(`/api/reports?date=${todayIso}&mine=1`),
          fetch(`/api/calendar-items?start=${todayIso}&end=${todayIso}&mine=1`),
        ]);
        const data = await repRes.json();
        const calData = await calRes.json();
        const calItems: Array<{ id: number; kind: "task" | "note"; content: string; done: number }> =
          calData.items || [];

        setTodayCalendarNotes(
          calItems.filter((it) => it.kind === "note").map((it) => ({ id: it.id, content: it.content }))
        );
        const calTasks = calItems.filter((it) => it.kind === "task");

        const r = data.reports?.[0];
        let baseTasks: ReportTask[] = DEFAULT_TASKS.map((t) => ({ ...t }));

        if (r) {
          setMainGoal(r.main_goal || "");
          const loadedTasks: ReportTask[] = Array.isArray(r.tasks) ? r.tasks : [];
          const count = Math.max(3, loadedTasks.length);
          baseTasks = Array.from({ length: count }).map((_, i) => ({
            id: String(loadedTasks[i]?.id || i + 1),
            title: loadedTasks[i]?.title || "",
            done: Boolean(loadedTasks[i]?.done),
            note: loadedTasks[i]?.note || "",
          }));
          setEnteringTime(r.entering_time || "");
          setMorningSubmitted(Boolean(r.morning_submitted_at));
          setDaySummary(r.day_summary || "");
          setTomorrowPlan(r.tomorrow_plan || "");
          setEfficiencyScore(typeof r.efficiency_score === "number" ? r.efficiency_score : 8);
          setExitingTime(r.exiting_time || "");
          setNightSubmitted(Boolean(r.night_submitted_at));
          setPointsEarned(r.points_earned || 0);
          setActiveMode(r.morning_submitted_at ? "night" : "morning");
        } else {
          setActiveMode("morning");
        }

        // Merge today's scheduled calendar tasks into morning tasks
        for (const ct of calTasks) {
          const title = ct.content.trim();
          if (!title) continue;
          const alreadyExists = baseTasks.some((t) => t.title.trim() === title);
          if (!alreadyExists) {
            const emptyIdx = baseTasks.findIndex((t) => !t.title.trim());
            if (emptyIdx !== -1) {
              baseTasks[emptyIdx] = {
                ...baseTasks[emptyIdx],
                title,
                done: ct.done === 1,
              };
            } else {
              baseTasks.push({
                id: `cal-${ct.id}`,
                title,
                done: ct.done === 1,
                note: "",
              });
            }
          }
        }
        setTasks(baseTasks);
      } finally {
        setLoading(false);
      }
    }
    loadToday();
  }, [todayIso]);

  function updateTask(idx: number, patch: Partial<ReportTask>) {
    setTasks((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }

  function addTask() {
    setTasks((prev) => [
      ...prev,
      { id: String(Date.now()), title: "", done: false, note: "" },
    ]);
  }

  function removeTask(idx: number) {
    if (tasks.length <= 3) return;
    setTasks((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave(section: "morning" | "night") {
    setSaving(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          report_date: todayIso,
          section,
          main_goal: mainGoal,
          tasks,
          entering_time: enteringTime,
          day_summary: daySummary,
          tomorrow_plan: tomorrowPlan,
          efficiency_score: efficiencyScore,
          exiting_time: exitingTime,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const pts = data.pointsEarned ?? 0;
        const streak = data.streak ?? 1;
        setPointsEarned(pts);
        if (section === "morning") setMorningSubmitted(true);
        if (section === "night") setNightSubmitted(true);
        setPopup({
          title:
            section === "morning"
              ? "آفرین! برنامه‌ریزی صبح ثبت شد ☀️"
              : "فوق‌العاده! گزارش شب ثبت شد 🌙",
          subtitle:
            section === "morning"
              ? "روز پربازدهی داشته باشید؛ تکمیل کارها امتیاز شما را بیشتر می‌کند."
              : "خسته نباشید! استمرار شما در ثبت گزارش‌ها باعث رشد رتبه‌تان می‌شود.",
          points: pts,
          streak,
        });
        onReportSaved?.();
      }
    } finally {
      setSaving(false);
    }
  }

  const efficiencyEmoji =
    efficiencyScore >= 9 ? "🔥" : efficiencyScore >= 7 ? "🌟" : efficiencyScore >= 5 ? "⚡" : "🌱";
  const efficiencyLabel =
    efficiencyScore >= 9
      ? "عالی و فوق‌العاده"
      : efficiencyScore >= 7
      ? "خوب و پربازده"
      : efficiencyScore >= 5
      ? "متوسط"
      : "نیاز به تمرکز بیشتر";

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 bg-stone-200 rounded-3xl" />
        <div className="h-72 bg-stone-200 rounded-3xl" />
      </div>
    );
  }

  const sliderPercent = ((efficiencyScore - 1) / 9) * 100;

  return (
    <div className="space-y-4">
      {/* Congratulation Popup */}
      {popup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl border border-amber-200 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-emerald-600 text-white flex items-center justify-center mx-auto shadow-lg">
              <PartyPopper className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-stone-900">{popup.title}</h3>
              <p className="text-xs text-stone-600 leading-relaxed">{popup.subtitle}</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
                <div className="text-[11px] font-bold text-emerald-700">امتیاز امروز</div>
                <div className="text-xl font-black text-emerald-900 mt-0.5">
                  +{toPersianDigits(popup.points)}
                </div>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3">
                <div className="text-[11px] font-bold text-orange-700 flex items-center justify-center gap-1">
                  <Flame className="w-3.5 h-3.5" />
                  <span>استریک شما</span>
                </div>
                <div className="text-xl font-black text-orange-900 mt-0.5">
                  {toPersianDigits(popup.streak)} روز
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPopup(null)}
              className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition"
            >
              ادامه
            </button>
          </div>
        </div>
      )}

      {/* Top Hero Card */}
      <div className="bg-gradient-to-l from-emerald-800 to-emerald-950 text-white rounded-3xl p-5 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-emerald-200 font-medium">سلام {userName} عزیز 👋</p>
            <h2 className="text-lg font-extrabold mt-0.5">{formatJalaliFull(todayIso)}</h2>
          </div>
          <div className="bg-white/15 backdrop-blur-sm rounded-2xl px-3.5 py-2 text-center shrink-0">
            <div className="flex items-center justify-center gap-1 text-amber-300 text-xs font-bold">
              <Award className="w-4 h-4" />
              <span>امتیاز امروز</span>
            </div>
            <div className="text-xl font-black mt-0.5">{toPersianDigits(pointsEarned)}</div>
          </div>
        </div>

        {/* Checked Status Pills */}
        <div className="flex flex-wrap gap-2 mt-4">
          <span
            className={`text-xs px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 ${
              morningSubmitted
                ? "bg-emerald-500/35 text-emerald-50 border border-emerald-400/40"
                : "bg-white/10 text-stone-200"
            }`}
          >
            {morningSubmitted ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            )}
            {morningSubmitted ? "برنامه صبح ثبت شد" : "برنامه صبح ثبت نشده"}
          </span>
          <span
            className={`text-xs px-3 py-1.5 rounded-full font-bold flex items-center gap-1.5 ${
              nightSubmitted
                ? "bg-emerald-500/35 text-emerald-50 border border-emerald-400/40"
                : "bg-white/10 text-stone-200"
            }`}
          >
            {nightSubmitted ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-sky-300" />
            )}
            {nightSubmitted ? "گزارش شب ثبت شد" : "گزارش شب ثبت نشده"}
          </span>
        </div>
      </div>

      {/* Scheduled Calendar Notes for Today */}
      {todayCalendarNotes.length > 0 && (
        <div className="bg-sky-50/80 border border-sky-200 rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
            <StickyNote className="w-4 h-4 text-sky-600" />
            <span>یادداشت‌های تقویم برای امروز</span>
          </div>
          {todayCalendarNotes.map((note) => (
            <div key={note.id} className="text-xs text-sky-950 bg-white/80 rounded-xl px-3 py-2 border border-sky-100">
              {note.content}
            </div>
          ))}
        </div>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 bg-stone-200/70 p-1.5 rounded-2xl">
        <button
          type="button"
          onClick={() => setActiveMode("morning")}
          className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
            activeMode === "morning"
              ? "bg-white text-emerald-900 shadow-sm"
              : "text-stone-600 hover:text-stone-900"
          }`}
        >
          <Sun className="w-4 h-4 text-amber-500" />
          <span>برنامه‌ریزی صبح</span>
          {morningSubmitted && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
        </button>
        <button
          type="button"
          onClick={() => setActiveMode("night")}
          className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
            activeMode === "night"
              ? "bg-white text-emerald-900 shadow-sm"
              : "text-stone-600 hover:text-stone-900"
          }`}
        >
          <Moon className="w-4 h-4 text-indigo-500" />
          <span>گزارش شب</span>
          {nightSubmitted && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
        </button>
      </div>

      {/* MORNING PLANNING */}
      {activeMode === "morning" && (
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-stone-200/80 space-y-5">
          <div>
            <label className="flex items-center gap-1.5 text-sm font-bold text-stone-800 mb-2">
              <Target className="w-4 h-4 text-emerald-600" />
              <span>هدف اصلی امروز</span>
            </label>
            <input
              type="text"
              value={mainGoal}
              onChange={(e) => setMainGoal(e.target.value)}
              placeholder="مثلاً: هماهنگی ۲ بازدید باغ‌ویلا در کردزار و تماس با ۵ مالک"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-stone-800">
                کارهای مهم امروز (حداقل ۳ کار)
              </label>
              <button
                type="button"
                onClick={addTask}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>افزودن کار</span>
              </button>
            </div>
            {tasks.map((task, idx) => (
              <div key={task.id} className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold flex items-center justify-center shrink-0">
                  {toPersianDigits(idx + 1)}
                </span>
                <input
                  type="text"
                  value={task.title}
                  onChange={(e) => updateTask(idx, { title: e.target.value })}
                  placeholder={`کار مهم ${toPersianDigits(idx + 1)}...`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
                />
                {tasks.length > 3 && (
                  <button
                    type="button"
                    onClick={() => removeTask(idx)}
                    className="p-2 rounded-xl text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    aria-label="حذف کار"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-sm font-bold text-stone-800 mb-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>ساعت ورود</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="time"
                dir="ltr"
                value={enteringTime}
                onChange={(e) => setEnteringTime(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm text-center font-bold"
              />
              <button
                type="button"
                onClick={() => setEnteringTime(getTehranTimeHHMM())}
                className="px-4 py-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold shrink-0 transition"
              >
                ثبت ساعت الان
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("morning")}
            className="w-full py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-700/20 transition disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "در حال ذخیره..." : "ثبت برنامه‌ریزی صبح"}</span>
          </button>
        </div>
      )}

      {/* NIGHT REPORT */}
      {activeMode === "night" && (
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-stone-200/80 space-y-5">
          {/* Tasks Status & Short Report */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-stone-800">
                وضعیت کارهای امروز
              </label>
              <button
                type="button"
                onClick={addTask}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>کار جدید</span>
              </button>
            </div>

            {tasks.map((task, idx) => (
              <div
                key={task.id}
                className={`rounded-2xl border p-3.5 transition ${
                  task.done
                    ? "border-emerald-300 bg-emerald-50/50"
                    : "border-stone-200 bg-stone-50/60"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => updateTask(idx, { done: !task.done })}
                    className="mt-0.5 shrink-0 text-emerald-700"
                    aria-label="تغییر وضعیت کار"
                  >
                    {task.done ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    ) : (
                      <Circle className="w-6 h-6 text-stone-400" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0 space-y-2">
                    <input
                      type="text"
                      value={task.title}
                      onChange={(e) => updateTask(idx, { title: e.target.value })}
                      placeholder={`کار ${toPersianDigits(idx + 1)}...`}
                      className={`w-full bg-transparent font-semibold text-sm focus:outline-none ${
                        task.done ? "line-through text-stone-500" : "text-stone-800"
                      }`}
                    />
                    <input
                      type="text"
                      value={task.note}
                      onChange={(e) => updateTask(idx, { note: e.target.value })}
                      placeholder="گزارش کوتاه انجام این کار..."
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Day Summary */}
          <div>
            <label className="block text-sm font-bold text-stone-800 mb-2">
              خلاصه گزارش امروز
            </label>
            <textarea
              rows={3}
              value={daySummary}
              onChange={(e) => setDaySummary(e.target.value)}
              placeholder="امروز چه بازدیدها یا تماس‌هایی انجام شد؟"
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
            />
          </div>

          {/* Tomorrow Plan */}
          <div>
            <label className="block text-sm font-bold text-stone-800 mb-2">
              برنامه فردا
            </label>
            <textarea
              rows={2}
              value={tomorrowPlan}
              onChange={(e) => setTomorrowPlan(e.target.value)}
              placeholder="مهم‌ترین کارهای فردا..."
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
            />
          </div>

          {/* Attractive Scroll / Slider Bar for Efficiency 1-10 */}
          <div className="bg-gradient-to-br from-stone-50 to-emerald-50/40 rounded-2xl p-4 border border-stone-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-stone-800">امتیاز بهره‌وری امروز</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-emerald-200 text-xs font-black text-emerald-800 shadow-xs">
                <span>{efficiencyEmoji}</span>
                <span>{toPersianDigits(efficiencyScore)} از ۱۰</span>
                <span className="text-stone-400">•</span>
                <span className="font-bold text-emerald-700">{efficiencyLabel}</span>
              </span>
            </div>

            {/* Interactive Range Slider */}
            <div dir="ltr" className="relative pt-2 pb-1">
              <div className="w-full h-3.5 bg-stone-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    efficiencyScore >= 8
                      ? "bg-gradient-to-r from-emerald-500 to-emerald-600"
                      : efficiencyScore >= 5
                      ? "bg-gradient-to-r from-amber-400 to-amber-500"
                      : "bg-gradient-to-r from-rose-400 to-rose-500"
                  }`}
                  style={{ width: `${sliderPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={efficiencyScore}
                onChange={(e) => setEfficiencyScore(Number(e.target.value))}
                aria-label="امتیاز بهره‌وری روز"
                className="w-full h-6 opacity-0 cursor-pointer absolute inset-0 top-1"
              />
              {/* Custom visual thumb */}
              <div
                className="pointer-events-none absolute top-0.5 -translate-x-1/2 w-6 h-6 rounded-full bg-white border-4 border-emerald-600 shadow-md transition-all duration-150"
                style={{ left: `${sliderPercent}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] font-bold text-stone-400 px-0.5">
              <span>۱ (ضعیف)</span>
              <span>۵ (متوسط)</span>
              <span>۱۰ (فوق‌العاده)</span>
            </div>
          </div>

          {/* Exiting Time */}
          <div>
            <label className="flex items-center gap-1.5 text-sm font-bold text-stone-800 mb-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>ساعت خروج</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="time"
                dir="ltr"
                value={exitingTime}
                onChange={(e) => setExitingTime(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm text-center font-bold"
              />
              <button
                type="button"
                onClick={() => setExitingTime(getTehranTimeHHMM())}
                className="px-4 py-3 rounded-xl bg-indigo-100 hover:bg-indigo-200 text-indigo-900 text-xs font-bold shrink-0 transition"
              >
                ثبت ساعت الان
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave("night")}
            className="w-full py-3.5 rounded-2xl bg-indigo-700 hover:bg-indigo-800 active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-700/20 transition disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "در حال ذخیره..." : "ثبت گزارش شب"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
