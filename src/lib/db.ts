import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { addDaysISO, getTehranDateISO } from "./jalali";
import { calculateDailyReportPoints, ReportTask } from "./gamification";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "soltani.db");

let dbInstance: DatabaseSync | null = null;

export function hashPin(pin: string): string {
  return crypto.createHash("sha256").update(`soltani:${pin}`).digest("hex");
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      pin_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'worker')),
      phone TEXT DEFAULT '',
      specialty TEXT DEFAULT '',
      avatar_color TEXT DEFAULT '#059669',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS daily_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      report_date TEXT NOT NULL,
      main_goal TEXT DEFAULT '',
      tasks_json TEXT NOT NULL DEFAULT '[]',
      entering_time TEXT DEFAULT '',
      morning_submitted_at TEXT DEFAULT '',
      day_summary TEXT DEFAULT '',
      tomorrow_plan TEXT DEFAULT '',
      efficiency_score INTEGER DEFAULT NULL,
      exiting_time TEXT DEFAULT '',
      night_submitted_at TEXT DEFAULT '',
      points_earned INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, report_date),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS point_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      points INTEGER NOT NULL,
      reason TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'bonus',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS weekly_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      session_date TEXT NOT NULL,
      week_start_date TEXT NOT NULL,
      week_end_date TEXT NOT NULL,
      business_status TEXT DEFAULT '',
      final_report TEXT DEFAULT '',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS weekly_session_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      admin_score INTEGER NOT NULL DEFAULT 5,
      admin_note TEXT DEFAULT '',
      reports_count INTEGER NOT NULL DEFAULT 0,
      avg_efficiency REAL NOT NULL DEFAULT 0,
      tasks_done INTEGER NOT NULL DEFAULT 0,
      UNIQUE(session_id, user_id),
      FOREIGN KEY(session_id) REFERENCES weekly_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS calendar_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_date TEXT NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('task', 'note')) DEFAULT 'task',
      content TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  if (countRow.cnt === 0) {
    seedDatabase(db);
  }

  dbInstance = db;
  return db;
}

function seedDatabase(db: DatabaseSync) {
  const insertUser = db.prepare(`
    INSERT INTO users (name, username, pin_hash, role, phone, specialty, avatar_color)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const adminId = Number(
    insertUser.run(
      "علی سلطانی",
      "admin",
      hashPin("1234"),
      "admin",
      "09120000001",
      "مدیریت املاک سلطانی شهریار",
      "#b45309"
    ).lastInsertRowid
  );

  const workers = [
    {
      name: "امیرحسین زلفی",
      username: "amir",
      phone: "09121112233",
      specialty: "مشاور ارشد باغ‌ویلا شهریار",
      color: "#059669",
      effBase: 9,
    },
    {
      name: "سارا کریمی",
      username: "sara",
      phone: "09122223344",
      specialty: "کارشناس فایل‌یابی و ویلا",
      color: "#0d9488",
      effBase: 9,
    },
    {
      name: "رضا محمدی",
      username: "reza",
      phone: "09123334455",
      specialty: "مشاور باغچه و زمین کشاورزی",
      color: "#0284c7",
      effBase: 8,
    },
    {
      name: "مهدی رضایی",
      username: "mehdi",
      phone: "09124445566",
      specialty: "مشاور بازدید و فروش",
      color: "#7c3aed",
      effBase: 7,
    },
  ];

  const workerIds: number[] = [];
  for (const w of workers) {
    const id = Number(
      insertUser.run(w.name, w.username, hashPin("1234"), "worker", w.phone, w.specialty, w.color)
        .lastInsertRowid
    );
    workerIds.push(id);
  }

  const todayIso = getTehranDateISO();
  const sampleGoals = [
    "هماهنگی ۳ بازدید باغ‌ویلا در کردزار و ملارد",
    "تماس با ۱۰ مالک برای بروزرسانی قیمت فایل‌های باغچه",
    "عکاسی و ثبت فایل ویلا ۱۰۰۰ متری در وحیدیه",
    "پیگیری مشتریان بازدید دیروز و ارسال پیشنهاد جایگزین",
  ];

  const insertReport = db.prepare(`
    INSERT INTO daily_reports (
      user_id, report_date, main_goal, tasks_json, entering_time, morning_submitted_at,
      day_summary, tomorrow_plan, efficiency_score, exiting_time, night_submitted_at, points_earned
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Seed past 4 days (excluding today so today is fresh for testing, except 2 workers who already checked in this morning)
  for (let d = 1; d <= 4; d++) {
    const dateIso = addDaysISO(todayIso, -d);
    workerIds.forEach((uid, idx) => {
      if (d === 3 && idx === 3) return; // skip 1 day for mehdi for realism
      const tasks: ReportTask[] = [
        { id: "1", title: "تماس با ۵ مالک باغچه در شهریار", done: true, note: "۳ فایل جدید قیمت‌گذاری شد" },
        { id: "2", title: "برگزاری بازدید مشتری باغ‌ویلا", done: idx < 3, note: idx < 3 ? "مشتری بسیار راضی بود" : "موکول به فردا" },
        { id: "3", title: "ثبت و بروزرسانی فایل‌ها در سیستم", done: idx < 2 || d % 2 === 0, note: "انجام شد" },
      ];
      const eff = Math.min(10, Math.max(6, workers[idx].effBase - (d % 2)));
      const entering = idx === 0 ? "08:50" : idx === 1 ? "09:10" : "09:35";
      const goalText = sampleGoals[(idx + d) % sampleGoals.length];
      const summaryText =
        "بازدیدهای خوبی انجام شد و فایل‌های جدید باغ‌ویلا در محدوده کردزار و فردوسیه پیگیری گردید.";
      const tomorrowText = "پیگیری نهایی مشتری بازدید امروز و تماس با مالکین جدید";
      const pts = calculateDailyReportPoints({
        hasMorningPlan: true,
        mainGoal: goalText,
        enteringTime: entering,
        tasks,
        hasNightReport: true,
        daySummary: summaryText,
        tomorrowPlan: tomorrowText,
        exitingTime: "18:30",
        efficiencyScore: eff,
      });

      insertReport.run(
        uid,
        dateIso,
        goalText,
        JSON.stringify(tasks),
        entering,
        `${dateIso}T${entering}:00`,
        summaryText,
        tomorrowText,
        eff,
        "18:30",
        `${dateIso}T18:30:00`,
        pts
      );
    });
  }

  // Today: Amir & Sara already submitted morning plan
  const todayMorningTasks: ReportTask[] = [
    { id: "1", title: "بازدید باغ‌ویلا ۱۲۰۰ متری در کردزار ساعت ۱۱", done: false, note: "" },
    { id: "2", title: "تماس با ۳ مشتری متقاضی باغچه ۵۰۰ متری", done: false, note: "" },
    { id: "3", title: "بررسی قیمت‌های جدید محدوده فرارت", done: false, note: "" },
  ];
  insertReport.run(
    workerIds[0],
    todayIso,
    "بستن قرار بازدید و پیش‌قرارداد باغ‌ویلا کردزار",
    JSON.stringify(todayMorningTasks),
    "09:00",
    `${todayIso}T09:00:00`,
    "",
    "",
    null,
    "",
    "",
    20
  );

  // Bonus point events
  const insertBonus = db.prepare(`
    INSERT INTO point_events (user_id, points, reason, category, created_by)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertBonus.run(workerIds[0], 50, "ثبت قرارداد موفق باغچه ۶۰۰ متری در فرارت", "deal", adminId);
  insertBonus.run(workerIds[1], 30, "فایل‌یابی ۳ باغ‌ویلای لوکس در کردزار", "listing", adminId);
  insertBonus.run(workerIds[2], 20, "هماهنگی ۴ بازدید موفق در هفته گذشته", "visit", adminId);

  // Sample weekly session
  const sessionDate = addDaysISO(todayIso, -2);
  const weekStart = addDaysISO(todayIso, -8);
  const weekEnd = addDaysISO(todayIso, -2);
  const sessionId = Number(
    db
      .prepare(
        `INSERT INTO weekly_sessions (title, session_date, week_start_date, week_end_date, business_status, final_report, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        "جلسه هفتگی بررسی عملکرد و فایل‌های باغ‌ویلا",
        sessionDate,
        weekStart,
        weekEnd,
        "بازار باغ‌ویلا در شهریار رو به رشد است؛ تقاضا برای باغچه‌های ۵۰۰ تا ۸۰۰ متری با سند و انشعابات تکمیل بسیار بالاست.",
        "در این هفته تمرکز روی فایل‌یابی دقیق و قیمت‌گذاری منصفانه در محدوده کردزار، فرارت و وحیدیه بود. تیم عملکرد بسیار خوبی در پیگیری مشتریان داشت.",
        adminId
      ).lastInsertRowid
  );

  const insertScore = db.prepare(`
    INSERT INTO weekly_session_scores (session_id, user_id, admin_score, admin_note, reports_count, avg_efficiency, tasks_done)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertScore.run(sessionId, workerIds[0], 9, "پیگیری عالی مشتریان و ثبت قرارداد موفق", 4, 8.8, 11);
  insertScore.run(sessionId, workerIds[1], 9, "فایل‌یابی قوی و گزارش‌نویسی منظم", 4, 8.5, 10);
  insertScore.run(sessionId, workerIds[2], 8, "پیشرفت خوب در بازدیدهای باغچه", 4, 7.8, 8);
  insertScore.run(sessionId, workerIds[3], 7, "نیاز به نظم بیشتر در ثبت گزارش شب", 3, 6.7, 5);
}
