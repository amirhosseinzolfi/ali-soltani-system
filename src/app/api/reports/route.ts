import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { calculateDailyReportPoints, ReportTask } from "@/lib/gamification";
import { addDaysISO, getTehranDateISO } from "@/lib/jalali";

function getUserStreak(userId: number, todayIso: string): number {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT report_date FROM daily_reports WHERE user_id = ? AND (morning_submitted_at != '' OR night_submitted_at != '')"
    )
    .all(userId) as Array<{ report_date: string }>;
  const dates = new Set(rows.map((r) => r.report_date));
  let streak = 0;
  let cursor = dates.has(todayIso) ? todayIso : addDaysISO(todayIso, -1);
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const dateParam = searchParams.get("date");
  const startParam = searchParams.get("start");
  const endParam = searchParams.get("end");
  const targetUserIdParam = searchParams.get("userId");
  const mineParam = searchParams.get("mine");

  const db = getDb();

  let query = `
    SELECT r.*, u.name as user_name, u.username, u.specialty, u.avatar_color
    FROM daily_reports r
    JOIN users u ON u.id = r.user_id
    WHERE 1=1
  `;
  const params: Array<string | number> = [];

  if (user.role !== "admin" || mineParam === "1" || targetUserIdParam === "me") {
    query += " AND r.user_id = ?";
    params.push(user.id);
  } else if (targetUserIdParam && targetUserIdParam !== "all") {
    query += " AND r.user_id = ?";
    params.push(Number(targetUserIdParam));
  }

  if (dateParam) {
    query += " AND r.report_date = ?";
    params.push(dateParam);
  } else if (startParam && endParam) {
    query += " AND r.report_date >= ? AND r.report_date <= ?";
    params.push(startParam, endParam);
  }

  query += " ORDER BY r.report_date DESC, r.updated_at DESC";

  const rows = db.prepare(query).all(...params) as Array<Record<string, unknown>>;
  const formatted = rows.map((row) => {
    let tasks: ReportTask[] = [];
    try {
      tasks = JSON.parse(String(row.tasks_json || "[]"));
    } catch {
      tasks = [];
    }
    return { ...row, tasks };
  });

  return NextResponse.json({ reports: formatted, todayIso: getTehranDateISO() });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const reportDate = String(body.report_date || getTehranDateISO());
    const section = String(body.section || "morning"); // 'morning' | 'night' | 'both'

    const db = getDb();
    const existing = db
      .prepare("SELECT * FROM daily_reports WHERE user_id = ? AND report_date = ?")
      .get(user.id, reportDate) as Record<string, unknown> | undefined;

    let mainGoal = String(existing?.main_goal ?? "");
    let tasks: ReportTask[] = [];
    try {
      tasks = JSON.parse(String(existing?.tasks_json ?? "[]"));
    } catch {
      tasks = [];
    }
    let enteringTime = String(existing?.entering_time ?? "");
    let morningSubmittedAt = String(existing?.morning_submitted_at ?? "");
    let daySummary = String(existing?.day_summary ?? "");
    let tomorrowPlan = String(existing?.tomorrow_plan ?? "");
    let efficiencyScore: number | null =
      typeof existing?.efficiency_score === "number" ? (existing.efficiency_score as number) : null;
    let exitingTime = String(existing?.exiting_time ?? "");
    let nightSubmittedAt = String(existing?.night_submitted_at ?? "");

    const nowIso = new Date().toISOString();

    if (section === "morning" || section === "both") {
      mainGoal = String(body.main_goal ?? mainGoal).trim();
      if (Array.isArray(body.tasks)) {
        tasks = body.tasks.map((t: Partial<ReportTask>, idx: number) => ({
          id: String(t.id || idx + 1),
          title: String(t.title || "").trim(),
          done: Boolean(t.done),
          note: String(t.note || "").trim(),
        }));
      }
      enteringTime = String(body.entering_time ?? enteringTime).trim();
      if (!morningSubmittedAt) morningSubmittedAt = nowIso;
    }

    if (section === "night" || section === "both") {
      if (Array.isArray(body.tasks)) {
        tasks = body.tasks.map((t: Partial<ReportTask>, idx: number) => ({
          id: String(t.id || idx + 1),
          title: String(t.title || "").trim(),
          done: Boolean(t.done),
          note: String(t.note || "").trim(),
        }));
      }
      daySummary = String(body.day_summary ?? daySummary).trim();
      tomorrowPlan = String(body.tomorrow_plan ?? tomorrowPlan).trim();
      if (body.efficiency_score !== undefined && body.efficiency_score !== null) {
        efficiencyScore = Math.min(10, Math.max(1, Number(body.efficiency_score)));
      }
      exitingTime = String(body.exiting_time ?? exitingTime).trim();
      if (!nightSubmittedAt) nightSubmittedAt = nowIso;
    }

    const pointsEarned = calculateDailyReportPoints({
      hasMorningPlan: Boolean(morningSubmittedAt || mainGoal || enteringTime),
      mainGoal,
      enteringTime,
      tasks,
      hasNightReport: Boolean(nightSubmittedAt || daySummary || efficiencyScore !== null),
      daySummary,
      tomorrowPlan,
      exitingTime,
      efficiencyScore,
    });

    db.prepare(
      `
      INSERT INTO daily_reports (
        user_id, report_date, main_goal, tasks_json, entering_time, morning_submitted_at,
        day_summary, tomorrow_plan, efficiency_score, exiting_time, night_submitted_at, points_earned, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id, report_date) DO UPDATE SET
        main_goal = excluded.main_goal,
        tasks_json = excluded.tasks_json,
        entering_time = excluded.entering_time,
        morning_submitted_at = excluded.morning_submitted_at,
        day_summary = excluded.day_summary,
        tomorrow_plan = excluded.tomorrow_plan,
        efficiency_score = excluded.efficiency_score,
        exiting_time = excluded.exiting_time,
        night_submitted_at = excluded.night_submitted_at,
        points_earned = excluded.points_earned,
        updated_at = datetime('now')
      `
    ).run(
      user.id,
      reportDate,
      mainGoal,
      JSON.stringify(tasks),
      enteringTime,
      morningSubmittedAt,
      daySummary,
      tomorrowPlan,
      efficiencyScore,
      exitingTime,
      nightSubmittedAt,
      pointsEarned
    );

    const saved = db
      .prepare("SELECT * FROM daily_reports WHERE user_id = ? AND report_date = ?")
      .get(user.id, reportDate) as Record<string, unknown>;

    const streak = getUserStreak(user.id, getTehranDateISO());

    return NextResponse.json({
      report: { ...saved, tasks },
      pointsEarned,
      streak,
    });
  } catch {
    return NextResponse.json({ error: "خطا در ذخیره گزارش روزانه." }, { status: 500 });
  }
}
