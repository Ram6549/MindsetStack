/* ─── Design Tokens ──────────────────────────────────────────────── */
export const C = {
  bg:     "#0A0A0F",
  panel:  "#12121C",
  card:   "#1A1A2E",
  deep:   "#16213E",
  purple: "#6A0DAD",
  purp2:  "#8B2FC9",
  neon:   "#A855F7",
  gold:   "#FFD700",
  lime:   "#39FF14",
  green:  "#22C55E",
  red:    "#EF4444",
  orange: "#F97316",
  white:  "#FFFFFF",
  off:    "#E2E8F0",
  gray:   "#6B7280",
  lgray:  "#374151",
  border: "#1E1E30",
};

/* ─── Date ───────────────────────────────────────────────────────── */
export const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];
export const DAY_LTRS = ["S","M","T","W","T","F","S"];

/* ─── Task metadata ──────────────────────────────────────────────── */
export const TASK_CATS = [
  "Deep Work","Health","Learning","Admin","Creative","Personal","Meeting","Other",
];

export const TASK_PRIS = [
  { label: "🔴 CRITICAL", col: "#EF4444" },
  { label: "🟠 HIGH",     col: "#F97316" },
  { label: "🟡 MEDIUM",   col: "#FFD700" },
  { label: "🟢 LOW",      col: "#22C55E" },
  { label: "⚪ OPTIONAL", col: "#6B7280" },
];

export const TASK_STATS = [
  { label: "⬜ To Do",       bg: "#1A1A2E", fg: "#E2E8F0" },
  { label: "🔄 In Progress", bg: "#1D3557", fg: "#60A5FA" },
  { label: "✅ Done",        bg: "#143D1A", fg: "#39FF14" },
  { label: "⏭ Rolled Over",  bg: "#2D1B00", fg: "#F97316" },
  { label: "❌ Skipped",     bg: "#3D0F0F", fg: "#EF4444" },
];

/* ─── Default habits ─────────────────────────────────────────────── */
export const DEFAULT_HABITS = [
  "💪  Morning Workout",
  "🧘  Meditation / Breathwork",
  "📖  Read 30 Minutes",
  "💧  Drink 3L Water",
  "🥗  Eat Clean / No Junk",
  "😴  Sleep by 10:30 PM",
  "📝  Journal / Gratitude",
  "🚫  No Social Media",
  "🎯  Deep Work (2h+)",
  "🌿  Walk Outside",
].map(n => ({ name: n, avoid: false }));

/* ─── Data version for future migrations ─────────────────────────── */
export const DATA_VERSION = 1;
