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
  const [activeMode, setActiveMode] = useState<"morning" | "night">(() => {
    const hour = Number(getTehranTimeHHMM().split(":")[0]);
    return hour >= 14 ? "night" : "morning";
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState("");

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

  useEffect(() => {
    async function loadToday() {
      setLoading(true);
      try {
        const res = await fetch(`/api/reports?date=${todayIso}`);
        const data = await res.json();
        const r = data.reports?.[0];
        if (r) {
          setMainGoal(r.main_goal || "");
          const loadedTasks: ReportTask[] = Array.isArray(r.tasks) ? r.tasks : [];
          const padded = [0, 1, 2].map((i) => ({
            id: String(i + 1),
            title: loadedTasks[i]?.title || "",
            done: Boolean(loadedTasks[i]?.done),
            note: loadedTasks[i]?.note || "",
          }));
          setTasks(padded);
          setEnteringTime(r.entering_time || "");
          setMorningSubmitted(Boolean(r.morning_submitted_at));
          setDaySummary(r.day_summary || "");
          setTomorrowPlan(r.tomorrow_plan || "");
          setEfficiencyScore(typeof r.efficiency_score === "number" ? r.efficiency_score : 8);
          setExitingTime(r.exiting_time || "");
          setNightSubmitted(Boolean(r.night_submitted_at));
          setPointsEarned(r.points_earned || 0);
        }
      } finally {
        setLoading(false);
      }
    }
    loadToday();
  }, [todayIso]);

  function updateTask(idx: number, patch: Partial<ReportTask>) {
    setTasks((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  }

  async function handleSave(section: "morning" | "night") {
    setSaving(true);
    setSavedBanner("");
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
        setPointsEarned(data.pointsEarned ?? 0);
        if (section === "morning") setMorningSubmitted(true);
        if (section === "night") setNightSubmitted(true);
        setSavedBanner(
          section === "morning"
            ? `برنامه‌ریزی صبح ثبت شد! امتیاز امروز تا الان: ${toPersianDigits(data.pointsEarned ?? 0)}`
            : `گزارش شب با موفقیت ثبت شد! مجموع امتیاز امروز: ${toPersianDigits(data.pointsEarned ?? 0)}`
        );
        onReportSaved?.();
      }
    } finally {
      setSaving(false);
    }
  }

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
        <div className="h-24 bg-stone-200 rounded-2xl" />
        <div className="h-72 bg-stone-200 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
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

        {/* Status Pills */}
        <div className="flex flex-wrap gap-2 mt-4">
          <span
            className={`text-xs px-3 py-1 rounded-full font-medium flex items-center gap-1.5 ${
              morningSubmitted ? "bg-emerald-500/30 text-emerald-100" : "bg-white/10 text-stone-200"
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-300" />
            {morningSubmitted ? "برنامه صبح ثبت شده" : "برنامه صبح در انتظار ثبت"}
          </span>
          <span
            className={`text-xs px-3 py-1 rounded-full font-medium flex items-center gap-1.5 ${
              nightSubmitted ? "bg-emerald-500/30 text-emerald-100" : "bg-white/10 text-stone-200"
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-sky-300" />
            {nightSubmitted ? "گزارش شب ثبت شده" : "گزارش شب در انتظار ثبت"}
          </span>
        </div>
      </div>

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
        </button>
      </div>

      {savedBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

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
            <label className="block text-sm font-bold text-stone-800">
              ۳ کار مهم امروز (اولویت‌های اصلی)
            </label>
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
              </div>
            ))}
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-sm font-bold text-stone-800 mb-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>ساعت ورود به دفتر / شروع کار</span>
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
            <p className="text-[11px] text-stone-500 mt-1.5">
              ثبت ورود قبل از ۹:۳۰ صبح شامل ۵ امتیاز سحرخیزی می‌شود 🌅
            </p>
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
                وضعیت کارهای برنامه‌ریزی صبح
              </label>
              <span className="text-[11px] text-stone-500">تیک بزنید و توضیح بنویسید</span>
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
                      placeholder={`کار ${toPersianDigits(idx + 1)} (در صورت نیاز وارد کنید)`}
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
              placeholder="امروز چه بازدیدهایی انجام شد؟ چه فایل‌ها یا مشتریان جدیدی پیگیری شدند؟"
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
              placeholder="مهم‌ترین کارهایی که فردا باید پیگیری شود..."
              className="w-full px-4 py-3 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
            />
          </div>

          {/* Efficiency 1-10 Interactive Progress Bar */}
          <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-stone-800">امتیاز بهره‌وری امروز</span>
              <span className="text-sm font-extrabold text-emerald-700">
                {toPersianDigits(efficiencyScore)} از ۱۰ — {efficiencyLabel}
              </span>
            </div>

            {/* Progress Bar Visual */}
            <div className="w-full h-3 bg-stone-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  efficiencyScore >= 8
                    ? "bg-emerald-600"
                    : efficiencyScore >= 5
                    ? "bg-amber-500"
                    : "bg-rose-500"
                }`}
                style={{ width: `${efficiencyScore * 10}%` }}
              />
            </div>

            {/* 1..10 Selectable Buttons */}
            <div className="grid grid-cols-10 gap-1 pt-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setEfficiencyScore(num)}
                  className={`py-2 rounded-lg text-xs font-extrabold transition ${
                    efficiencyScore === num
                      ? "bg-emerald-700 text-white shadow-sm scale-105"
                      : num <= efficiencyScore
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-white border border-stone-200 text-stone-600"
                  }`}
                >
                  {toPersianDigits(num)}
                </button>
              ))}
            </div>
          </div>

          {/* Exiting Time */}
          <div>
            <label className="flex items-center gap-1.5 text-sm font-bold text-stone-800 mb-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>ساعت خروج / پایان کار</span>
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
