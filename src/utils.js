import { MONTHS } from "./constants.js";

/** Days in month (1-indexed result) */
export const dim = (y, m) => new Date(y, m + 1, 0).getDate();

/** Month key string "YYYY-MM" */
export const mkey = (y, m) => `${y}-${String(m).padStart(2, "0")}`;

/* ─── Habit helpers ──────────────────────────────────────────────── */
export const habitName  = (h) => (typeof h === "string" ? h : h?.name) || "";
export const habitAvoid = (h) => (typeof h === "object" && h !== null) ? !!h.avoid : false;
export const toHabitObj = (h) => typeof h === "string" ? { name: h, avoid: false } : h;
export const habitSucceeded = (habit, value) => value === (habitAvoid(habit) ? "missed" : "done");

/** Include today, but never count future days toward a habit score. */
export const elapsedDays = (year, month, now = new Date()) => {
  if (year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth())) return 0;
  return year === now.getFullYear() && month === now.getMonth() ? now.getDate() : dim(year, month);
};

export const weekStart = (date) => {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return monday;
};

/** Ordinal suffix for a day number */
export const ordinal = (d) => {
  if (d === 1 || d === 21 || d === 31) return `${d}st`;
  if (d === 2 || d === 22) return `${d}nd`;
  if (d === 3 || d === 23) return `${d}rd`;
  return `${d}th`;
};

/** Build a month label like "Mar 2026" */
export const monthLabel = (m, y) => `${MONTHS[m].slice(0, 3)} ${y}`;
