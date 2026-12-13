import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ReportTask } from "@/lib/gamification";
import { addDaysISO, getTehranDateISO } from "@/lib/jalali";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "لطفاً وارد حساب خود شوید." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const preview = searchParams.get("preview");
  const db = getDb();

  if (preview === "1") {
    const weekEnd = searchParams.get("end") || getTehranDateISO();
    const weekStart = searchParams.get("start") || addDaysISO(weekEnd, -6);
    const workers = db
      .prepare("SELECT id, name, specialty, avatar_color FROM users WHERE role = 'worker' AND active = 1")
      .all() as Array<{ id: number; name: string; specialty: string; avatar_color: string }>;

    const reports = db
      .prepare(
        "SELECT user_id, tasks_json, efficiency_score, night_submitted_at FROM daily_reports WHERE report_date >= ? AND report_date <= ?"
      )
      .all(weekStart, weekEnd) as Array<{
      user_id: number;
      tasks_json: string;
      efficiency_score: number | null;
      night_submitted_at: string;
    }>;

    const workerSummaries = workers.map((w) => {
      const wr = reports.filter((r) => r.user_id === w.id);
      let tasksDone = 0;
      let effSum = 0;
      let effCnt = 0;
      for (const r of wr) {
        try {
          const parsed = JSON.parse(r.tasks_json || "[]") as ReportTask[];
          tasksDone += parsed.filter((t) => t.title?.trim() && t.done).length;
        } catch {
          // ignore
        }
        if (typeof r.efficiency_score === "number") {
          effSum += r.efficiency_score;
          effCnt += 1;
        }
      }
      return {
        user_id: w.id,
        name: w.name,
        specialty: w.specialty,
        avatar_color: w.avatar_color,
        reports_count: wr.length,
        tasks_done: tasksDone,
        avg_efficiency: effCnt > 0 ? Number((effSum / effCnt).toFixed(1)) : 0,
      };
    });

    return NextResponse.json({ weekStart, weekEnd, workerSummaries });
  }

  const sessions = db
    .prepare("SELECT * FROM weekly_sessions ORDER BY session_date DESC, id DESC")
    .all() as Array<Record<string, unknown>>;

  const scores = db
    .prepare(
      `SELECT wss.*, u.name as user_name, u.specialty, u.avatar_color
       FROM weekly_session_scores wss
       JOIN users u ON u.id = wss.user_id
       ORDER BY wss.admin_score DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const enriched = sessions.map((s) => ({
    ...s,
    scores: scores.filter((sc) => sc.session_id === s.id),
  }));

  return NextResponse.json({ sessions: enriched });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "فقط مدیریت می‌تواند جلسه هفتگی ثبت کند." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const sessionDate = String(body.session_date || getTehranDateISO());
    const weekStart = String(body.week_start_date || addDaysISO(sessionDate, -6));
    const weekEnd = String(body.week_end_date || sessionDate);
    const businessStatus = String(body.business_status || "").trim();
    const finalReport = String(body.final_report || "").trim();
    const workerScores = Array.isArray(body.scores) ? body.scores : [];

    if (!title || !finalReport) {
      return NextResponse.json({ error: "عنوان جلسه و گزارش نهایی الزامی است." }, { status: 400 });
    }

    const db = getDb();
    const sessionId = Number(
      db
        .prepare(
          `INSERT INTO weekly_sessions (title, session_date, week_start_date, week_end_date, business_status, final_report, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(title, sessionDate, weekStart, weekEnd, businessStatus, finalReport, user.id).lastInsertRowid
    );

    const insertScore = db.prepare(
      `INSERT INTO weekly_session_scores (session_id, user_id, admin_score, admin_note, reports_count, avg_efficiency, tasks_done)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    const insertPoint = db.prepare(
      "INSERT INTO point_events (user_id, points, reason, category, created_by) VALUES (?, ?, ?, ?, ?)"
    );

    for (const sc of workerScores) {
      const uid = Number(sc.user_id);
      const adminScore = Math.min(10, Math.max(1, Number(sc.admin_score || 5)));
      insertScore.run(
        sessionId,
        uid,
        adminScore,
        String(sc.admin_note || "").trim(),
        Number(sc.reports_count || 0),
        Number(sc.avg_efficiency || 0),
        Number(sc.tasks_done || 0)
      );

      // Award gamification points based on weekly session score
      const bonus = adminScore >= 9 ? 40 : adminScore >= 7 ? 20 : 10;
      insertPoint.run(uid, bonus, `امتیاز جلسه هفتگی (${title}) - نمره ${adminScore}/۱۰`, "weekly", user.id);
    }

    return NextResponse.json({ id: sessionId });
  } catch {
    return NextResponse.json({ error: "خطا در ثبت جلسه هفتگی." }, { status: 500 });
  }
}

