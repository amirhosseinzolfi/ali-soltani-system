import { LevelInfo, ReportTask } from "@/lib/gamification";

export interface AuthUser {
  id: number;
  name: string;
  username: string;
  role: "admin" | "worker";
  phone: string;
  specialty: string;
  avatar_color: string;
  active?: number;
}

export interface QuickAccount {
  id: number;
  name: string;
  username: string;
  role: "admin" | "worker";
  specialty: string;
  avatar_color: string;
}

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

export interface CalendarItemRow {
  id: number;
  user_id: number;
  user_name?: string;
  item_date: string;
  kind: "task" | "note";
  content: string;
  done: number;
}
