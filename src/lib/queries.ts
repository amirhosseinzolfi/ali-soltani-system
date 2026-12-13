import { getDb } from "./db";
import { BADGES, getLevelForPoints, LevelInfo, ReportTask } from "./gamification";
import { addDaysISO, getTehranDateISO } from "./jalali";

export interface LeaderboardEntry {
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
  level: LevelInfo;
  badges: string[];
  todayStatus: "complete" | "morning_only" | "none";
}

function computeStreak(reportDatesWithNight: Set<string>, todayIso: string): number {
  let streak = 0;
  let cursor = reportDatesWithNight.has(todayIso) ? todayIso : addDaysISO(todayIso, -1);
  while (reportDatesWithNight.has(cursor)) {
    streak += 1;
    cursor = addDaysISO(cursor, -1);
  }
  return streak;
}

export function getLeaderboard(): LeaderboardEntry[] {
  const db = getDb();
  const todayIso = getTehranDateISO();

  const workers = db
    .prepare(
      "SELECT id, name, username, specialty, avatar_color FROM users WHERE role = 'worker' AND active = 1"
    )
    .all() as Array<{
    id: number;
    name: string;
    username: string;
    specialty: string;
    avatar_color: string;
  }>;

  const reports = db
    .prepare(
      `SELECT user_id, report_date, tasks_json, entering_time, morning_submitted_at,
              efficiency_score, night_submitted_at, points_earned
       FROM daily_reports`
    )
    .all() as Array<{
    user_id: number;
    report_date: string;
    tasks_json: string;
    entering_time: string;
    morning_submitted_at: string;
    efficiency_score: number | null;
    night_submitted_at: string;
    points_earned: number;
  }>;

  const bonuses = db
    .prepare("SELECT user_id, COALESCE(SUM(points), 0) as total_bonus FROM point_events GROUP BY user_id")
    .all() as Array<{ user_id: number; total_bonus: number }>;

  const weeklyStars = db
    .prepare("SELECT DISTINCT user_id FROM weekly_session_scores WHERE admin_score >= 9")
    .all() as Array<{ user_id: number }>;
  const weeklyStarSet = new Set(weeklyStars.map((r) => r.user_id));

  const bonusMap = new Map<number, number>();
  for (const b of bonuses) bonusMap.set(b.user_id, b.total_bonus);

  const entries: LeaderboardEntry[] = workers.map((w) => {
    const userReports = reports.filter((r) => r.user_id === w.id);
    let reportPoints = 0;
    let tasksDone = 0;
    let effSum = 0;
    let effCount = 0;
    let nightReportsCount = 0;
    let hasEarlyBird = false;
    let hasHighEff = false;
    let hasTaskMaster = false;
    const nightDates = new Set<string>();
    let todayStatus: "complete" | "morning_only" | "none" = "none";

    for (const r of userReports) {
      reportPoints += r.points_earned;
      if (r.entering_time && r.entering_time <= "09:30") hasEarlyBird = true;
      let parsedTasks: ReportTask[] = [];
      try {
        parsedTasks = JSON.parse(r.tasks_json || "[]");
      } catch {
        parsedTasks = [];
      }
      const doneToday = parsedTasks.filter((t) => t.title?.trim() && t.done).length;
      tasksDone += doneToday;
      if (doneToday >= 3) hasTaskMaster = true;

      if (r.night_submitted_at) {
        nightReportsCount += 1;
        nightDates.add(r.report_date);
      }
      if (typeof r.efficiency_score === "number") {
        effSum += r.efficiency_score;
        effCount += 1;
        if (r.efficiency_score >= 9) hasHighEff = true;
      }

      if (r.report_date === todayIso) {
        if (r.night_submitted_at) todayStatus = "complete";
        else if (r.morning_submitted_at) todayStatus = "morning_only";
      }
    }

    const streak = computeStreak(nightDates, todayIso);
    const streakBonus = streak >= 7 ? 50 : streak >= 3 ? 20 : 0;
    const bonusPoints = (bonusMap.get(w.id) ?? 0) + streakBonus;
    const totalPoints = reportPoints + bonusPoints;

    const badges: string[] = [];
    if (hasEarlyBird) badges.push("early_bird");
    if (streak >= 3) badges.push("streak_3");
    if (streak >= 7) badges.push("streak_7");
    if (hasHighEff) badges.push("high_efficiency");
    if (hasTaskMaster) badges.push("task_master");
    if (weeklyStarSet.has(w.id)) badges.push("weekly_star");

    return {
      id: w.id,
      name: w.name,
      username: w.username,
      specialty: w.specialty,
      avatar_color: w.avatar_color,
      totalPoints,
      reportPoints,
      bonusPoints,
      reportsCount: userReports.length,
      nightReportsCount,
      tasksDone,
      avgEfficiency: effCount > 0 ? Number((effSum / effCount).toFixed(1)) : 0,
      streak,
      level: getLevelForPoints(totalPoints),
      badges: badges.filter((id) => BADGES.some((b) => b.id === id)),
      todayStatus,
    };
  });

  entries.sort((a, b) => b.totalPoints - a.totalPoints || b.avgEfficiency - a.avgEfficiency);
  return entries;
}

