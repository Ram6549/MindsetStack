import { DATA_VERSION } from "./constants.js";
import { dim } from "./utils.js";
import { validateEvents } from "./calendar.js";

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

/* ─── Low-level storage ──────────────────────────────────────────── */
export const load = (k) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; }
  catch { return null; }
};
export const save = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch { throw new Error("Could not save data. Storage may be full or unavailable. Export a backup before closing."); }
};

// localStorage has no transactions. Roll back completed writes on a failure.
const writeBatch = (entries) => {
  const previous = entries.map(([key]) => [key, localStorage.getItem(key)]);
  let written = 0;
  try {
    for (const [key, value] of entries) {
      if (value === undefined) localStorage.removeItem(key);
      else save(key, value);
      written++;
    }
  } catch (error) {
    let rollbackFailed = false;
    for (let i = written - 1; i >= 0; i--) {
      const [key, value] = previous[i];
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch { rollbackFailed = true; }
    }
    if (rollbackFailed) throw new Error("Storage failed during recovery. Keep this window open and export a backup before retrying.");
    throw error;
  }
};

/* ─── Profile key helpers ────────────────────────────────────────── */
const PROFILE_LIST_KEY = "ms-profiles";
const ACTIVE_PROF_KEY  = "ms-active-profile";

export const profKey = (id, suffix) => {
  if (id === "default") return `ms-${suffix}`;
  return `ms-p-${id}-${suffix}`;
};

/* ─── Profile list ───────────────────────────────────────────────── */
export const loadProfiles = () => {
  const stored = load(PROFILE_LIST_KEY);
  if (Array.isArray(stored) && stored.length && stored.every(p => p && typeof p.id === "string" && typeof p.name === "string")) return stored;
  return [{ id: "default", name: "Default Profile", createdAt: Date.now() }];
};
export const saveProfiles = (p) => save(PROFILE_LIST_KEY, p);
export const getActiveId  = () => {
  const id = localStorage.getItem(ACTIVE_PROF_KEY);
  const profiles = loadProfiles();
  return profiles.some(p => p.id === id) ? id : profiles[0].id;
};
export const setActiveId  = (id) => localStorage.setItem(ACTIVE_PROF_KEY, id);

export const saveProfileState = (id, habits, completions, tasks) => writeBatch([
  [profKey(id, "habits"), habits],
  [profKey(id, "completions"), completions],
  [profKey(id, "tasks"), tasks],
]);

const profileEntries = (id, data) => [
  [profKey(id, "habits"), data.habits ?? []],
  [profKey(id, "completions"), data.completions ?? {}],
  [profKey(id, "tasks"), data.tasks ?? {}],
  [profKey(id, "reviews"), data.reviews ?? {}],
  [profKey(id, "events"), data.events ?? []],
];

export const loadEvents = id => validateEvents(load(profKey(id, "events")) ?? []);
export const saveEvents = (id, events) => save(profKey(id, "events"), validateEvents(events));

export const validateImport = (jsonText) => {
  if (typeof jsonText !== "string" || new Blob([jsonText]).size > MAX_IMPORT_BYTES) throw new Error("Profile files must be 2 MB or smaller.");
  const data = JSON.parse(jsonText, (key, value) => {
    if (["__proto__", "constructor", "prototype"].includes(key)) throw new Error("Unsupported property in profile.");
    return value;
  });
  const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const text = (value, max = 10000) => typeof value === "string" && value.length <= max;
  const requireValid = (condition, field) => { if (!condition) throw new Error(`Invalid ${field} in profile.`); };
  const monthDays = key => {
    requireValid(/^\d{4}-(0\d|1[01])$/.test(key), "month key");
    const [year, month] = key.split("-").map(Number);
    return dim(year, month);
  };
  requireValid(record(data) && data._export === "mindsetstack-profile", "file");
  requireValid(data.version === DATA_VERSION, "data version");
  requireValid(record(data.profile) && text(data.profile.name, 1000), "profile name");
  requireValid(Array.isArray(data.habits) && data.habits.length <= 500, "habits");
  data.habits.forEach(h => requireValid(text(h, 1000) || (record(h) && text(h.name, 1000) && typeof h.avoid === "boolean"), "habit"));
  for (const field of ["completions", "tasks", "reviews"]) requireValid(record(data[field]), field);
  for (const [month, habits] of Object.entries(data.completions)) {
    const days = monthDays(month);
    requireValid(record(habits), "completions");
    for (const [index, entries] of Object.entries(habits)) {
      requireValid(/^(0|[1-9]\d*)$/.test(index) && Number(index) < data.habits.length && record(entries), "habit index");
      for (const [day, value] of Object.entries(entries)) requireValid(/^[1-9]\d*$/.test(day) && Number(day) <= days && [null, "done", "missed"].includes(value), "completion");
    }
  }
  for (const [month, tasks] of Object.entries(data.tasks)) {
    const days = monthDays(month);
    requireValid(Array.isArray(tasks) && tasks.length <= 10000, "tasks");
    const ids = new Set();
    for (const task of tasks) {
      requireValid(record(task) && Number.isSafeInteger(task.id) && task.id >= 0 && !ids.has(task.id), "task id");
      ids.add(task.id);
      requireValid(Number.isInteger(task.num) && task.num >= 1 && task.num <= days, "task day");
      requireValid(Number.isInteger(task.slot) && task.slot >= 1, "task slot");
      for (const field of ["task", "category", "priority", "time", "status"]) requireValid(text(task[field]), `task ${field}`);
      requireValid(task.notes === undefined || text(task.notes, 100000), "task notes");
    }
  }
  for (const [month, weeks] of Object.entries(data.reviews)) {
    const days = monthDays(month);
    requireValid(record(weeks), "reviews");
    for (const [week, review] of Object.entries(weeks)) {
      requireValid(/^[0-4]$/.test(week) && Number(week) < Math.ceil(days / 7) && record(review), "review week");
      for (const [field, value] of Object.entries(review)) requireValid(["wins", "struggles", "lessons", "gratitude", "goals"].includes(field) && text(value, 100000), "review text");
    }
  }
  validateEvents(data.events ?? []);
  return data;
};

/* ─── Export / Import ────────────────────────────────────────────── */
export const exportProfile = (id, name, currentData = {}) => {
  const data = {
    _export: "mindsetstack-profile",
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    profile: { id, name },
    habits:      load(profKey(id, "habits"))      || [],
    completions: load(profKey(id, "completions")) || {},
    tasks:       load(profKey(id, "tasks"))       || {},
    reviews:     load(profKey(id, "reviews"))     || {},
    events:      loadEvents(id),
    ...currentData,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `mindsetstack-${name.toLowerCase().replace(/\s+/g, "-")}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

export const importProfile = (jsonText, existingProfiles) => {
  const data = validateImport(jsonText);
  const newId   = "p" + crypto.randomUUID();
  const newName = data.profile?.name ? data.profile.name + " (imported)" : "Imported Profile";
  const newProf = { id: newId, name: newName, createdAt: Date.now() };
  const updated = [...existingProfiles, newProf];
  writeBatch([...profileEntries(newId, data), [PROFILE_LIST_KEY, updated]]);
  return { newProf, updated };
};

/* ─── Reset / Delete ─────────────────────────────────────────────── */
export const resetProfileData = (id) => {
  writeBatch(profileEntries(id, {}));
};

/* ─── Recycle Bin ─────────────────────────────────────────────────── */
const PROFILE_BIN_KEY = "ms-profile-bin";
export const loadBin  = () => load(PROFILE_BIN_KEY) || [];
const saveBin  = (b) => save(PROFILE_BIN_KEY, b);

export const moveProfileToBin = (id, name, remainingProfiles) => {
  const snapshot = {
    id, name, deletedAt: Date.now(),
    habits:      load(profKey(id, "habits"))      || [],
    completions: load(profKey(id, "completions")) || {},
    tasks:       load(profKey(id, "tasks"))       || {},
    reviews:     load(profKey(id, "reviews"))     || {},
    events:      loadEvents(id),
  };
  const bin     = loadBin();
  const updated = [snapshot, ...bin].slice(0, 10);
  writeBatch([
    [PROFILE_BIN_KEY, updated],
    [PROFILE_LIST_KEY, remainingProfiles],
    ...profileEntries(id, {}).map(([key]) => [key, undefined]),
  ]);
};

export const restoreProfileFromBin = (binItem, existingProfiles) => {
  const newId   = "p" + crypto.randomUUID();
  const newProf = { id: newId, name: binItem.name + " (restored)", createdAt: Date.now() };
  const updated = [...existingProfiles, newProf];
  writeBatch([
    ...profileEntries(newId, binItem),
    [PROFILE_LIST_KEY, updated],
    [PROFILE_BIN_KEY, loadBin().filter(b => b.deletedAt !== binItem.deletedAt)],
  ]);
  return { newProf, updated };
};

export const removeFromBin = (deletedAt) => {
  const updated = loadBin().filter(b => b.deletedAt !== deletedAt);
  saveBin(updated);
};

export const emptyBin = () => saveBin([]);

/* ─── Data migration ─────────────────────────────────────────────── */
export const migrateData = () => {
  const currentVersion = load("ms-data-version") || 0;
  if (currentVersion >= DATA_VERSION) return;
  // Future migrations go here:
  // if (currentVersion < 2) { ... migrate to v2 ... }
  save("ms-data-version", DATA_VERSION);
};
