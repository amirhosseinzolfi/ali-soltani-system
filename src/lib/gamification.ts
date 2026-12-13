export interface LevelInfo {
  level: number;
  title: string;
  minPoints: number;
  nextPoints: number | null;
  color: string;
  badgeEmoji: string;
}

export const LEVELS: LevelInfo[] = [
  { level: 1, title: "مشاور تازه‌کار", minPoints: 0, nextPoints: 150, color: "bg-stone-100 text-stone-700", badgeEmoji: "🌱" },
  { level: 2, title: "مشاور فعال", minPoints: 150, nextPoints: 350, color: "bg-emerald-100 text-emerald-800", badgeEmoji: "🌿" },
  { level: 3, title: "متخصص باغ‌ویلا", minPoints: 350, nextPoints: 650, color: "bg-teal-100 text-teal-800", badgeEmoji: "🏡" },
  { level: 4, title: "ستاره سلطانی", minPoints: 650, nextPoints: 1000, color: "bg-amber-100 text-amber-800", badgeEmoji: "⭐" },
  { level: 5, title: "شریک طلایی", minPoints: 1000, nextPoints: null, color: "bg-yellow-100 text-yellow-900", badgeEmoji: "👑" },
];

export function getLevelForPoints(points: number): LevelInfo {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (points >= lvl.minPoints) {
      current = lvl;
    }
  }
  return current;
}

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  emoji: string;
}

export const BADGES: BadgeDef[] = [
  { id: "early_bird", title: "سحرخیز باغ‌ویلا", description: "ثبت برنامه صبح قبل از ساعت ۹:۳۰", emoji: "🌅" },
  { id: "streak_3", title: "استریک ۳ روزه", description: "۳ روز متوالی گزارش کامل", emoji: "🔥" },
  { id: "streak_7", title: "استریک ۷ روزه", description: "۷ روز متوالی گزارش کامل", emoji: "⚡" },
  { id: "high_efficiency", title: "بهره‌وری عالی", description: "کسب امتیاز بهره‌وری ۹ یا ۱۰", emoji: "🎯" },
  { id: "task_master", title: "خوش‌قول", description: "تکمیل هر ۳ کار مهم روز", emoji: "✅" },
  { id: "weekly_star", title: "ستاره جلسه هفتگی", description: "امتیاز ۹ یا ۱۰ در جلسه هفتگی", emoji: "🏆" },
];

export interface ReportTask {
  id: string;
  title: string;
  done: boolean;
  note: string;
}

export function parseTasksJson(raw: unknown): ReportTask[] {
  try {
    const parsed = JSON.parse(String(raw || "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function computeConsecutiveStreak(
  dates: Set<string>,
  todayIso: string,
  addDaysFn: (iso: string, delta: number) => string
): number {
  let streak = 0;
  let cursor = dates.has(todayIso) ? todayIso : addDaysFn(todayIso, -1);
  while (dates.has(cursor)) {
    streak += 1;
    cursor = addDaysFn(cursor, -1);
  }
  return streak;
}

export function calculateDailyReportPoints(params: {
  hasMorningPlan: boolean;
  mainGoal?: string;
  enteringTime: string;
  tasks: ReportTask[];
  hasNightReport: boolean;
  daySummary?: string;
  tomorrowPlan?: string;
  exitingTime?: string;
  efficiencyScore: number | null;
}): number {
  let pts = 0;

  const validTasks = params.tasks.filter((t) => t.title.trim().length > 0);
  const doneTasks = validTasks.filter((t) => t.done);
  const notedTasks = validTasks.filter((t) => t.note && t.note.trim().length > 0);

  // Morning fields (rational field-based)
  if (params.mainGoal && params.mainGoal.trim().length > 0) {
    pts += 10;
  }
  if (params.enteringTime && params.enteringTime.trim().length > 0) {
    pts += 5;
    if (params.enteringTime <= "09:30") {
      pts += 5; // سحرخیز
    }
  }
  if (validTasks.length >= 3) {
    pts += 5;
  }

  // Tasks execution
  pts += doneTasks.length * 8;
  if (validTasks.length >= 3 && doneTasks.length === validTasks.length) {
    pts += 10; // تکمیل ۱۰۰٪ کارها
  }

  // Night fields (rational field-based)
  if (notedTasks.length > 0) {
    pts += 5;
  }
  if (params.daySummary && params.daySummary.trim().length > 0) {
    pts += 10;
  }
  if (params.tomorrowPlan && params.tomorrowPlan.trim().length > 0) {
    pts += 10;
  }
  if (params.exitingTime && params.exitingTime.trim().length > 0) {
    pts += 5;
  }
  if (params.efficiencyScore !== null && params.efficiencyScore !== undefined) {
    pts += 5;
  }

  return pts;
}
