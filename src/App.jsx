import { useState, useEffect, useCallback } from "react";
import { C, DEFAULT_HABITS, MONTHS } from "./constants";
import { dim, mkey, habitAvoid } from "./utils";
import {
  load, save, profKey, migrateData,
  loadProfiles, saveProfiles, getActiveId, setActiveId,
  importProfile as doImport, moveProfileToBin, restoreProfileFromBin,
  resetProfileData, removeFromBin, emptyBin, loadBin,
} from "./storage";

import MonthNav from "./components/MonthNav";
import GlobalDateSearch from "./components/GlobalDateSearch";
import ProfileManager from "./components/ProfileManager";
import DuplicateWarning from "./components/DuplicateWarning";
import QuickAddTask from "./components/QuickAddTask";

import HabitPage from "./pages/HabitPage";
import TaskPage from "./pages/TaskPage";
import DashPage from "./pages/DashPage";
import YearPage from "./pages/YearPage";
import ReviewPage from "./pages/ReviewPage";

import "./index.css";

const TABS = [
  { id: "habit", label: "💪 HABITS" },
  { id: "task",  label: "✅ TASKS" },
  { id: "dash",  label: "📊 DASHBOARD" },
  { id: "year",  label: "📅 YEAR VIEW" },
  { id: "review",label: "📝 REVIEW" },
];

export default function App() {
  const now = new Date();

  // Run migrations once
  useEffect(() => { migrateData(); }, []);

  // ── Profiles ──
  const [profiles,   setProfiles]   = useState(loadProfiles);
  const [activeId,   setActiveIdSt] = useState(getActiveId);
  const [showProfMgr, setShowProfMgr] = useState(false);
  const [bin,        setBin]        = useState(loadBin);
  const activeProfile = profiles.find(p => p.id === activeId) || profiles[0];

  // ── Core state ──
  const [tab,     setTab]     = useState("habit");
  const [year,    setYear]    = useState(now.getFullYear());
  const [month,   setMonth]   = useState(now.getMonth());
  const [habits,  setHabits]  = useState([]);
  const [completions, setCompletions] = useState({});
  const [allTasks, setAllTasks] = useState({});
  const [search,  setSearch]  = useState(false);
  const [quickAdd, setQuickAdd] = useState(false);
  const [jumpDay, setJumpDay] = useState(null);
  const [dupWarn, setDupWarn] = useState(false);

  const mk = mkey(year, month);
  const days = dim(year, month);
  const monthTasks = allTasks[mk] || [];

  // ── Load profile data ──
  useEffect(() => {
    const hk = profKey(activeId, "habits");
    const ck = profKey(activeId, "completions");
    const tk = profKey(activeId, "tasks");
    setHabits(load(hk) || DEFAULT_HABITS.map(h => ({ ...h })));
    setCompletions(load(ck) || {});
    setAllTasks(load(tk) || {});
  }, [activeId]);

  // ── Save effects (debounced) ──
  useEffect(() => {
    const tid = setTimeout(() => save(profKey(activeId, "habits"), habits), 200);
    return () => clearTimeout(tid);
  }, [habits, activeId]);

  useEffect(() => {
    const tid = setTimeout(() => save(profKey(activeId, "completions"), completions), 200);
    return () => clearTimeout(tid);
  }, [completions, activeId]);

  useEffect(() => {
    const tid = setTimeout(() => save(profKey(activeId, "tasks"), allTasks), 200);
    return () => clearTimeout(tid);
  }, [allTasks, activeId]);

  // ── Duplicate window detection ──
  useEffect(() => {
    const CH_KEY = "ms-active-channel";
    const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CH_KEY) : null;
    if (bc) {
      bc.postMessage("ping");
      const handler = (e) => { if (e.data === "ping") { bc.postMessage("pong"); } if (e.data === "pong") setDupWarn(true); };
      bc.onmessage = handler;
      return () => bc.close();
    }
  }, []);

  // Ctrl+K shortcut
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); setSearch(p => !p); }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // ── Habit helpers ──
  const getCell = useCallback((hIdx, day) => completions[mk]?.[hIdx]?.[day] || null, [completions, mk]);

  const toggleCell = useCallback((hIdx, day) => {
    setCompletions(prev => {
      const next = { ...prev };
      if (!next[mk]) next[mk] = {};
      if (!next[mk][hIdx]) next[mk][hIdx] = {};
      const cur = next[mk][hIdx][day];
      const avoid = habitAvoid(habits[hIdx]);

      let nv;
      if (avoid) {
        nv = cur === "done" ? "missed" : cur === "missed" ? null : "done";
      } else {
        nv = cur === "done" ? "missed" : cur === "missed" ? null : "done";
      }
      next[mk][hIdx][day] = nv;
      return next;
    });
  }, [mk, habits]);

  const habitDone = useCallback((hIdx) => {
    let cnt = 0;
    for (let d = 1; d <= days; d++) {
      const v = completions[mk]?.[hIdx]?.[d];
      const avoid = habitAvoid(habits[hIdx]);
      if (avoid) { if (v === "missed") cnt++; }
      else { if (v === "done") cnt++; }
    }
    return cnt;
  }, [completions, mk, days, habits]);

  const dayTotal = useCallback((day) => {
    let cnt = 0;
    habits.forEach((h, hi) => {
      const v = completions[mk]?.[hi]?.[day];
      if (habitAvoid(h)) { if (v === "missed") cnt++; }
      else { if (v === "done") cnt++; }
    });
    return cnt;
  }, [completions, mk, habits]);

  const deleteHabits = useCallback((indices) => {
    setHabits(prev => prev.filter((_, i) => !indices.includes(i)));
    setCompletions(prev => {
      const next = {};
      for (const mk2 of Object.keys(prev)) {
        next[mk2] = {};
        const oldMap = prev[mk2];
        let newIdx = 0;
        for (let i = 0; i < habits.length; i++) {
          if (!indices.includes(i)) { next[mk2][newIdx] = oldMap[i] || {}; newIdx++; }
        }
      }
      return next;
    });
  }, [habits]);

  // ── Task helpers ──
  const setMonthTasks = useCallback((updater) => {
    setAllTasks(prev => ({
      ...prev,
      [mk]: typeof updater === "function" ? updater(prev[mk] || []) : updater,
    }));
  }, [mk]);

  const updateTask = useCallback((id, field, value) => {
    setMonthTasks(prev => prev.map(t => t.id === id ? { ...t, [field]: value } : t));
  }, [setMonthTasks]);

  const handleQuickAdd = useCallback(({ text, day, cat, pri, time }) => {
    setMonthTasks(prev => {
      const maxId = prev.reduce((m, t) => Math.max(m, t.id), -1);
      return [...prev, {
        id: maxId + 1, num: day, slot: prev.filter(t => t.num === day).length + 1,
        task: text, category: cat, priority: pri, time, status: "⬜ To Do", notes: "",
      }];
    });
  }, [setMonthTasks]);

  // ── Profile operations ──
  const switchProfile = useCallback((id) => {
    setActiveId(id); setActiveIdSt(id);
  }, []);

  const createProfile = useCallback((name) => {
    const id = "p" + Date.now();
    const prof = { id, name, createdAt: Date.now() };
    const next = [...profiles, prof];
    setProfiles(next); saveProfiles(next);
    switchProfile(id);
  }, [profiles, switchProfile]);

  const deleteProfile = useCallback((id) => {
    const prof = profiles.find(p => p.id === id);
    if (prof) moveProfileToBin(id, prof.name);
    const next = profiles.filter(p => p.id !== id);
    setProfiles(next); saveProfiles(next);
    setBin(loadBin());
    if (activeId === id) switchProfile(next[0]?.id || "default");
  }, [profiles, activeId, switchProfile]);

  const resetProfile = useCallback((id) => {
    resetProfileData(id);
    if (id === activeId) { setHabits([]); setCompletions({}); setAllTasks({}); }
  }, [activeId]);

  const renameProfile = useCallback((id, name) => {
    const next = profiles.map(p => p.id === id ? { ...p, name } : p);
    setProfiles(next); saveProfiles(next);
  }, [profiles]);

  const handleImport = useCallback((json) => {
    const { updated } = doImport(json, profiles);
    setProfiles(updated);
  }, [profiles]);

  const handleRestore = useCallback((item) => {
    const { updated } = restoreProfileFromBin(item, profiles);
    setProfiles(updated);

    removeFromBin(item.deletedAt);
    setBin(loadBin());
  }, [profiles]);

  const handlePermDelete = useCallback((deletedAt) => {
    removeFromBin(deletedAt);
    setBin(loadBin());
  }, []);

  const handleEmptyBin = useCallback(() => {
    emptyBin();
    setBin([]);
  }, []);

  const handleJump = useCallback((y, m, d) => {
    setYear(y); setMonth(m); setTab("task");
    setJumpDay({ y, m, d });
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: C.bg }}>
      {dupWarn && <DuplicateWarning onContinue={() => setDupWarn(false)} onClose={() => window.close()} />}
      {search && <GlobalDateSearch allTasks={allTasks} allCompletions={completions} onClose={() => setSearch(false)} onJump={handleJump} />}
      {quickAdd && <QuickAddTask year={year} month={month} days={days} onAdd={handleQuickAdd} onClose={() => setQuickAdd(false)} />}
      {showProfMgr && (
        <ProfileManager profiles={profiles} activeId={activeId}
          onSwitch={switchProfile} onCreate={createProfile} onDelete={deleteProfile}
          onReset={resetProfile} onImport={handleImport} onClose={() => setShowProfMgr(false)}
          onRename={renameProfile} bin={bin} onRestore={handleRestore}
          onPermDelete={handlePermDelete} onEmptyBin={handleEmptyBin} />
      )}

      {/* Navbar */}
      <nav className="navbar" role="navigation" aria-label="Main navigation">
        <div className="navbar-brand">
          <div style={{ width: 32, height: 32, borderRadius: 8, background: `linear-gradient(135deg,${C.purple},${C.neon})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, boxShadow: `0 0 12px ${C.purple}66` }}>🧠</div>
          <span className="navbar-brand-text">MINDSETSTACK</span>
        </div>
        <div className="navbar-tabs" role="tablist">
          {TABS.map(t => (
            <button key={t.id} role="tab" aria-selected={tab === t.id}
              className={`navbar-tab${tab === t.id ? " active" : ""}`}
              onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="navbar-actions">
          <button onClick={() => setSearch(true)} className="btn-icon" aria-label="Search dates" title="Ctrl+K">🔍 Search</button>
          <button onClick={() => setQuickAdd(true)} className="btn-icon" style={{ background: C.purple, border: `1px solid ${C.purp2}`, color: C.white }}>✚ Quick Add</button>
          <button onClick={() => setShowProfMgr(true)} className="btn-icon" aria-label="Profiles" title={activeProfile.name}>
            👤 {activeProfile.name.length > 12 ? activeProfile.name.slice(0, 12) + "…" : activeProfile.name}
          </button>
        </div>
      </nav>

      {/* Body */}
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 28px" }}>
        {(tab === "habit" || tab === "task") && (
          <div style={{ marginBottom: 18 }}>
            <MonthNav year={year} month={month} setYear={setYear} setMonth={setMonth} />
          </div>
        )}

        {tab === "habit" && (
          <HabitPage habits={habits} setHabits={setHabits} deleteHabits={deleteHabits}
            year={year} month={month} days={days}
            toggleCell={toggleCell} getCell={getCell} habitDone={habitDone} dayTotal={dayTotal} />
        )}
        {tab === "task" && (
          <TaskPage tasks={monthTasks} setTasks={setMonthTasks} updateTask={updateTask}
            year={year} month={month} days={days} jumpDay={jumpDay}
            allTasks={allTasks} setAllTasks={setAllTasks} />
        )}
        {tab === "dash" && (
          <DashPage habits={habits} completions={completions} tasks={allTasks}
            year={year} month={month} days={days} />
        )}
        {tab === "year" && (
          <YearPage habits={habits} completions={completions} year={year} />
        )}
        {tab === "review" && (
          <ReviewPage habits={habits} completions={completions} tasks={allTasks}
            year={year} month={month} activeId={activeId} />
        )}
      </main>
    </div>
  );
}
