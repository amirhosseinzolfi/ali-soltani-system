"use client";

import React, { useEffect, useState } from "react";
import { Users, Plus, Star, FileText, TrendingUp, Check } from "lucide-react";
import { formatJalaliFull, formatJalaliShort, getTehranDateISO, toPersianDigits } from "@/lib/jalali";

interface SessionScore {
  id: number;
  user_id: number;
  user_name: string;
  specialty: string;
  avatar_color: string;
  admin_score: number;
  admin_note: string;
  reports_count: number;
  avg_efficiency: number;
  tasks_done: number;
}

interface WeeklySession {
  id: number;
  title: string;
  session_date: string;
  week_start_date: string;
  week_end_date: string;
  business_status: string;
  final_report: string;
  scores: SessionScore[];
}

interface PreviewWorker {
  user_id: number;
  name: string;
  specialty: string;
  avatar_color: string;
  reports_count: number;
  tasks_done: number;
  avg_efficiency: number;
  admin_score: number;
  admin_note: string;
}

interface WeeklySessionsViewProps {
  isAdmin: boolean;
}

export default function WeeklySessionsView({ isAdmin }: WeeklySessionsViewProps) {
  const [sessions, setSessions] = useState<WeeklySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // New session form
  const [title, setTitle] = useState("جلسه هفتگی بررسی عملکرد تیم املاک سلطانی");
  const [businessStatus, setBusinessStatus] = useState("");
  const [finalReport, setFinalReport] = useState("");
  const [weekStart, setWeekStart] = useState("");
  const [weekEnd, setWeekEnd] = useState("");
  const [workerDrafts, setWorkerDrafts] = useState<PreviewWorker[]>([]);
  const [saving, setSaving] = useState(false);

  async function loadSessions() {
    setLoading(true);
    try {
      const res = await fetch("/api/sessions");
      const data = await res.json();
      setSessions(data.sessions || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSessions();
  }, []);

  async function openNewSessionForm() {
    setShowForm(true);
    const res = await fetch("/api/sessions?preview=1");
    const data = await res.json();
    setWeekStart(data.weekStart);
    setWeekEnd(data.weekEnd);
    setWorkerDrafts(
      (data.workerSummaries || []).map((w: Omit<PreviewWorker, "admin_score" | "admin_note">) => ({
        ...w,
        admin_score: 8,
        admin_note: "",
      }))
    );
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          session_date: getTehranDateISO(),
          week_start_date: weekStart,
          week_end_date: weekEnd,
          business_status: businessStatus,
          final_report: finalReport,
          scores: workerDrafts,
        }),
      });
      if (res.ok) {
        setShowForm(false);
        setBusinessStatus("");
        setFinalReport("");
        await loadSessions();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="h-48 bg-stone-200 rounded-3xl animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-700" />
          <h2 className="text-base font-extrabold text-stone-900">جلسات هفتگی املاک</h2>
        </div>

        {isAdmin && !showForm && (
          <button
            type="button"
            onClick={openNewSessionForm}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت جلسه هفتگی</span>
          </button>
        )}
      </div>

      {/* Admin New Session Form */}
      {isAdmin && showForm && (
        <form
          onSubmit={handleCreateSession}
          className="bg-white rounded-3xl p-5 shadow-sm border border-emerald-200 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-emerald-900">برگزاری و ثبت جلسه هفتگی جدید</h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-stone-500 hover:text-stone-800"
            >
              انصراف
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">عنوان جلسه</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              وضعیت کلی کسب‌وکار و بازار باغ‌ویلا شهریار
            </label>
            <textarea
              rows={2}
              value={businessStatus}
              onChange={(e) => setBusinessStatus(e.target.value)}
              placeholder="وضعیت تقاضا، فایل‌های جدید، بازدیدها و قیمت‌ها..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
            />
          </div>

          {/* Worker Evaluations */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-stone-700">
              ارزیابی و امتیازدهی به مشاوران (عملکرد ۷ روز اخیر)
            </div>
            {workerDrafts.map((w, idx) => (
              <div key={w.user_id} className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: w.avatar_color }}
                    >
                      {w.name.slice(0, 1)}
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-stone-900">{w.name}</div>
                      <div className="text-[11px] text-stone-500">
                        {toPersianDigits(w.reports_count)} گزارش | {toPersianDigits(w.tasks_done)} کار | میانگین بهره‌وری {toPersianDigits(w.avg_efficiency)}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs font-extrabold text-emerald-700">
                    نمره: {toPersianDigits(w.admin_score)}/۱۰
                  </div>
                </div>

                <div className="grid grid-cols-10 gap-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() =>
                        setWorkerDrafts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, admin_score: num } : item))
                        )
                      }
                      className={`py-1.5 rounded-lg text-[11px] font-bold ${
                        w.admin_score === num
                          ? "bg-emerald-700 text-white"
                          : "bg-white border border-stone-200 text-stone-700"
                      }`}
                    >
                      {toPersianDigits(num)}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={w.admin_note}
                  onChange={(e) =>
                    setWorkerDrafts((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, admin_note: e.target.value } : item))
                    )
                  }
                  placeholder="نظر یا بازخورد مدیریت برای این مشاور..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">گزارش نهایی جلسه</label>
            <textarea
              rows={3}
              value={finalReport}
              onChange={(e) => setFinalReport(e.target.value)}
              placeholder="جمع‌بندی جلسه، تصمیمات و اهداف هفته آینده..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? "در حال ثبت..." : "ثبت نهایی جلسه و اعمال امتیازات"}</span>
          </button>
        </form>
      )}

      {/* Sessions List */}
      {sessions.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center text-sm text-stone-500 border border-stone-200/80">
          هنوز جلسه هفتگی ثبت نشده است.
        </div>
      ) : (
        sessions.map((s) => (
          <div
            key={s.id}
            className="bg-white rounded-3xl p-5 shadow-sm border border-stone-200/80 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-stone-900">{s.title}</h3>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  تاریخ جلسه: {formatJalaliFull(s.session_date)} (بازه{" "}
                  {formatJalaliShort(s.week_start_date)} تا {formatJalaliShort(s.week_end_date)})
                </p>
              </div>
            </div>

            {s.business_status && (
              <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 mb-1">
                  <TrendingUp className="w-4 h-4 text-emerald-700" />
                  <span>وضعیت کلی کسب‌وکار</span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">{s.business_status}</p>
              </div>
            )}

            {s.final_report && (
              <div className="bg-stone-50 rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-stone-800 mb-1">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <span>گزارش نهایی جلسه</span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">{s.final_report}</p>
              </div>
            )}

            {/* Worker Scores */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-stone-600">نتایج و امتیازات مشاوران:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {s.scores.map((sc) => (
                  <div
                    key={sc.id}
                    className="rounded-2xl border border-stone-200/80 p-3 flex items-start justify-between gap-2"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: sc.avatar_color }}
                      >
                        {sc.user_name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-stone-900">{sc.user_name}</div>
                        <div className="text-[11px] text-stone-500">
                          {toPersianDigits(sc.reports_count)} گزارش • {toPersianDigits(sc.tasks_done)} کار
                        </div>
                        {sc.admin_note && (
                          <div className="text-[11px] text-stone-700 mt-1 bg-stone-50 rounded-lg px-2 py-1">
                            {sc.admin_note}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 bg-amber-50 text-amber-800 px-2.5 py-1 rounded-xl text-xs font-black shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      <span>{toPersianDigits(sc.admin_score)}/۱۰</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

