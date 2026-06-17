import { DATA_VERSION } from "./constants";

/* ─── Low-level storage ──────────────────────────────────────────── */
export const load = (k) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; }
  catch { return null; }
};
export const save = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch { /* quota exceeded — silently fail */ }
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
  if (stored && stored.length) return stored;
  return [{ id: "default", name: "Default Profile", createdAt: Date.now() }];
};
export const saveProfiles = (p) => save(PROFILE_LIST_KEY, p);
export const getActiveId  = () => localStorage.getItem(ACTIVE_PROF_KEY) || "default";
export const setActiveId  = (id) => localStorage.setItem(ACTIVE_PROF_KEY, id);

/* ─── Export / Import ────────────────────────────────────────────── */
export const exportProfile = (id, name) => {
  const data = {
    _export: "mindsetstack-profile",
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    profile: { id, name },
    habits:      load(profKey(id, "habits"))      || [],
    completions: load(profKey(id, "completions")) || {},
    tasks:       load(profKey(id, "tasks"))       || {},
    reviews:     load(profKey(id, "reviews"))     || {},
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
  const data = JSON.parse(jsonText);
  if (data._export !== "mindsetstack-profile") throw new Error("Invalid file");
  const newId   = "p" + Date.now();
  const newName = data.profile?.name ? data.profile.name + " (imported)" : "Imported Profile";
  const newProf = { id: newId, name: newName, createdAt: Date.now() };
  if (data.habits)      save(profKey(newId, "habits"),      data.habits);
  if (data.completions) save(profKey(newId, "completions"), data.completions);
  if (data.tasks)       save(profKey(newId, "tasks"),       data.tasks);
  if (data.reviews)     save(profKey(newId, "reviews"),     data.reviews);
  const updated = [...existingProfiles, newProf];
  saveProfiles(updated);
  return { newProf, updated };
};

/* ─── Reset / Delete ─────────────────────────────────────────────── */
export const resetProfileData = (id) => {
  save(profKey(id, "habits"),      []);
  save(profKey(id, "completions"), {});
  save(profKey(id, "tasks"),       {});
  save(profKey(id, "reviews"),     {});
};

const deleteProfileData = (id) => {
  [profKey(id, "habits"), profKey(id, "completions"), profKey(id, "tasks"), profKey(id, "reviews")]
    .forEach(k => localStorage.removeItem(k));
};

/* ─── Recycle Bin ─────────────────────────────────────────────────── */
const PROFILE_BIN_KEY = "ms-profile-bin";
export const loadBin  = () => load(PROFILE_BIN_KEY) || [];
const saveBin  = (b) => save(PROFILE_BIN_KEY, b);

export const moveProfileToBin = (id, name) => {
  const snapshot = {
    id, name, deletedAt: Date.now(),
    habits:      load(profKey(id, "habits"))      || [],
    completions: load(profKey(id, "completions")) || {},
    tasks:       load(profKey(id, "tasks"))       || {},
    reviews:     load(profKey(id, "reviews"))     || {},
  };
  const bin     = loadBin();
  const updated = [snapshot, ...bin].slice(0, 10);
  saveBin(updated);
  deleteProfileData(id);
};

export const restoreProfileFromBin = (binItem, existingProfiles) => {
  const newId   = "p" + Date.now();
  const newProf = { id: newId, name: binItem.name + " (restored)", createdAt: Date.now() };
  if (binItem.habits)      save(profKey(newId, "habits"),      binItem.habits);
  if (binItem.completions) save(profKey(newId, "completions"), binItem.completions);
  if (binItem.tasks)       save(profKey(newId, "tasks"),       binItem.tasks);
  if (binItem.reviews)     save(profKey(newId, "reviews"),     binItem.reviews);
  const updated = [...existingProfiles, newProf];
  saveProfiles(updated);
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
