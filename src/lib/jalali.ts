import { toJalaali, toGregorian, jalaaliMonthLength } from "jalaali-js";

export const PERSIAN_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

export const PERSIAN_WEEKDAYS_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
export const PERSIAN_WEEKDAYS = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنج‌شنبه",
  "جمعه",
];

export function toPersianDigits(input: string | number): string {
  const digits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(input).replace(/\d/g, (d) => digits[Number(d)]);
}

/**
 * Returns YYYY-MM-DD in Asia/Tehran timezone
 */
export function getTehranDateISO(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

/**
 * Returns HH:MM in Asia/Tehran timezone
 */
export function getTehranTimeHHMM(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const h = parts.find((p) => p.type === "hour")?.value ?? "09";
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${h}:${m}`;
}

export function isoToJalali(isoDate: string): { jy: number; jm: number; jd: number } {
  const [gy, gm, gd] = isoDate.split("-").map(Number);
  return toJalaali(gy, gm, gd);
}

export function jalaliToIso(jy: number, jm: number, jd: number): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

/**
 * JS getDay() returns 0=Sun..6=Sat.
 * Persian week starts on Saturday=0, Sunday=1, ..., Friday=6.
 */
export function getPersianWeekdayIndex(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  const jsDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return (jsDay + 1) % 7;
}

export function formatJalaliFull(isoDate: string): string {
  const { jy, jm, jd } = isoToJalali(isoDate);
  const wd = PERSIAN_WEEKDAYS[getPersianWeekdayIndex(isoDate)];
  return `${wd}، ${toPersianDigits(jd)} ${PERSIAN_MONTHS[jm - 1]} ${toPersianDigits(jy)}`;
}

export function formatJalaliShort(isoDate: string): string {
  const { jy, jm, jd } = isoToJalali(isoDate);
  return `${toPersianDigits(jy)}/${toPersianDigits(String(jm).padStart(2, "0"))}/${toPersianDigits(String(jd).padStart(2, "0"))}`;
}

export function addDaysISO(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export interface CalendarDayCell {
  isoDate: string;
  jd: number;
  isToday: boolean;
}

export function buildJalaliMonthGrid(jy: number, jm: number): {
  leadingEmpty: number;
  days: CalendarDayCell[];
} {
  const totalDays = jalaaliMonthLength(jy, jm);
  const firstIso = jalaliToIso(jy, jm, 1);
  const leadingEmpty = getPersianWeekdayIndex(firstIso);
  const todayIso = getTehranDateISO();

  const days: CalendarDayCell[] = [];
  for (let jd = 1; jd <= totalDays; jd++) {
    const isoDate = jalaliToIso(jy, jm, jd);
    days.push({
      isoDate,
      jd,
      isToday: isoDate === todayIso,
    });
  }
  return { leadingEmpty, days };
}

