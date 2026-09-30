import { useState, useEffect, useLayoutEffect, useCallback } from "react";
import { C, DEFAULT_HABITS } from "./constants";
import { dim, mkey, habitSucceeded, elapsedDays } from "./utils";
import {
  load, profKey, migrateData, saveProfileState, exportProfile, loadEvents, saveEvents,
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
import CalendarPage from "./pages/CalendarPage";
import ReminderCenter from "./components/ReminderCenter";

import "./index.css";

const TABS = [
  { id: "habit", label: "💪 HABITS" },
  { id: "task",  label: "✅ TASKS" },
  { id: "calendar", label: "🗓 CALENDAR" },
  { id: "dash",  label: "📊 DASHBOARD" },
  { id: "year",  label: "📅 YEAR VIEW" },
  { id: "review",label: "📝 REVIEW" },
];

export default function App() {
  const now = new Date();

  const [storageError, setStorageError] = useState("");
  const [reviewRevision, setReviewRevision] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Report failed external storage writes.
    try { migrateData(); } catch (error) { setStorageError(error.message); }
  }, []);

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
  const [habits,  setHabits]  = useState(() => load(profKey(activeId, "habits")) ?? DEFAULT_HABITS.map(h => ({ ...h })));
  const [completions, setCompletions] = useState(() => load(profKey(activeId, "completions")) ?? {});
  const [allTasks, setAllTasks] = useState(() => load(profKey(activeId, "tasks")) ?? {});
  const [calendarEvents, setCalendarEvents] = useState(() => loadEvents(activeId));
  const [calendarDate, setCalendarDate] = useState(null);
  const [search,  setSearch]  = useState(false);
  const [quickAdd, setQuickAdd] = useState(false);
  const [jumpDay, setJumpDay] = useState(null);
  const [dupWarn, setDupWarn] = useState(false);

  const mk = mkey(year, month);
  const days = dim(year, month);
  const scoreDays = elapsedDays(year, month);
  const monthTasks = allTasks[mk] || [];

  const persistCurrent = useCallback(() => {
    saveProfileState(activeId, habits, completions, allTasks);
  }, [activeId, habits, completions, allTasks]);

  // Save each committed edit before the next interaction can switch/close the profile.
  useLayoutEffect(() => {
    try { persistCurrent(); }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Report failed external storage writes.
    catch (error) { setStorageError(error.message); }
  }, [persistCurrent]);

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
      const cur = prev[mk]?.[hIdx]?.[day];
      const nv = cur === "done" ? "missed" : cur === "missed" ? null : "done";
      return { ...prev, [mk]: { ...prev[mk], [hIdx]: { ...prev[mk]?.[hIdx], [day]: nv } } };
    });
  }, [mk]);

  const habitDone = useCallback((hIdx) => {
    let cnt = 0;
    for (let d = 1; d <= scoreDays; d++) {
      const v = completions[mk]?.[hIdx]?.[d];
      if (habitSucceeded(habits[hIdx], v)) cnt++;
    }
    return cnt;
  }, [completions, mk, scoreDays, habits]);

  const dayTotal = useCallback((day) => {
    if (day > scoreDays) return 0;
    let cnt = 0;
    habits.forEach((h, hi) => {
      const v = completions[mk]?.[hi]?.[day];
      if (habitSucceeded(h, v)) cnt++;
    });
    return cnt;
  }, [completions, mk, habits, scoreDays]);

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
    const nextHabits = load(profKey(id, "habits")) ?? DEFAULT_HABITS.map(h => ({ ...h }));
    const nextCompletions = load(profKey(id, "completions")) ?? {};
    const nextTasks = load(profKey(id, "tasks")) ?? {};
    const nextEvents = loadEvents(id);
    setActiveId(id);
    setActiveIdSt(id);
    setHabits(nextHabits);
    setCompletions(nextCompletions);
    setAllTasks(nextTasks);
    setCalendarEvents(nextEvents);
  }, [setActiveIdSt, setHabits, setCompletions, setAllTasks, setCalendarEvents]);

  const createProfile = useCallback((name) => {
    const id = "p" + crypto.randomUUID();
    const prof = { id, name, createdAt: Date.now() };
    const next = [...profiles, prof];
    saveProfiles(next); setProfiles(next);
    switchProfile(id);
  }, [profiles, switchProfile, setProfiles]);

  const deleteProfile = useCallback((id) => {
    const prof = profiles.find(p => p.id === id);
    const next = profiles.filter(p => p.id !== id);
    if (!prof || !next.length) return;
    if (activeId === id) switchProfile(next[0].id);
    moveProfileToBin(id, prof.name, next);
    setProfiles(next);
    setBin(loadBin());
  }, [profiles, activeId, switchProfile, setProfiles, setBin]);

  const resetProfile = useCallback((id) => {
    resetProfileData(id);
    if (id === activeId) {
      setHabits([]); setCompletions({}); setAllTasks({});
      setCalendarEvents([]);
      setReviewRevision(value => value + 1);
    }
  }, [activeId, setReviewRevision, setHabits, setCompletions, setAllTasks, setCalendarEvents]);

  const renameProfile = useCallback((id, name) => {
    const next = profiles.map(p => p.id === id ? { ...p, name } : p);
    saveProfiles(next); setProfiles(next);
  }, [profiles, setProfiles]);

  const handleImport = useCallback((json) => {
    const { updated } = doImport(json, profiles);
    setProfiles(updated);
  }, [profiles, setProfiles]);

  const handleRestore = useCallback((item) => {
    const { updated } = restoreProfileFromBin(item, profiles);
    setProfiles(updated);

    setBin(loadBin());
  }, [profiles, setProfiles, setBin]);

  const handlePermDelete = useCallback((deletedAt) => {
    removeFromBin(deletedAt);
    setBin(loadBin());
  }, [setBin]);

  const handleEmptyBin = useCallback(() => {
    emptyBin();
    setBin([]);
  }, [setBin]);

  const handleJump = useCallback((y, m, d) => {
    setYear(y); setMonth(m); setTab("task");
    setJumpDay({ y, m, d });
  }, [setYear, setMonth, setTab, setJumpDay]);

  const withStorageFeedback = (action) => (...args) => {
    try {
      persistCurrent();
      action(...args);
      setStorageError("");
    } catch (error) { setStorageError(error.message); }
  };

  const handleExport = (id, name) => {
    try {
      exportProfile(id, name, id === activeId ? { habits, completions, tasks: allTasks } : {});
    } catch (error) { setStorageError(error.message); }
  };

  const calendarChanged = useCallback((id, events) => {
    if (id === activeId) setCalendarEvents(events);
  }, [activeId, setCalendarEvents]);

  const changeCalendar = events => {
    saveEvents(activeId, events);
    setCalendarEvents(events);
  };

  const openCalendar = (id, date) => {
    try {
      if (!profiles.some(profile => profile.id === id)) return;
      persistCurrent();
      if (id !== activeId) switchProfile(id);
      setCalendarDate(date); setTab('calendar');
    } catch (error) { setStorageError(error.message); }
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg }}>
      <ReminderCenter profiles={profiles} onEventsChanged={calendarChanged} onOpen={openCalendar} />
      {storageError && <div role="alert" style={{ padding: 12, color: C.red }}>
        {storageError} <button onClick={withStorageFeedback(() => {})}>Retry save</button>
        <button onClick={() => handleExport(activeId, activeProfile.name)}>Export backup</button>
      </div>}
      {dupWarn && <DuplicateWarning onContinue={() => setDupWarn(false)} onClose={() => window.close()} />}
      {search && <GlobalDateSearch allTasks={allTasks} onClose={() => setSearch(false)} onJump={handleJump} />}
      {quickAdd && <QuickAddTask year={year} month={month} days={days} onAdd={handleQuickAdd} onClose={() => setQuickAdd(false)} />}
      {showProfMgr && (
        <ProfileManager profiles={profiles} activeId={activeId}
          onSwitch={withStorageFeedback(switchProfile)} onCreate={withStorageFeedback(createProfile)} onDelete={withStorageFeedback(deleteProfile)}
          onReset={withStorageFeedback(resetProfile)} onImport={handleImport} onClose={() => setShowProfMgr(false)}
          onRename={withStorageFeedback(renameProfile)} bin={bin} onRestore={withStorageFeedback(handleRestore)}
          onPermDelete={withStorageFeedback(handlePermDelete)} onEmptyBin={withStorageFeedback(handleEmptyBin)} onExport={handleExport} error={storageError} />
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
          <HabitPage key={activeId} habits={habits} setHabits={setHabits} deleteHabits={deleteHabits}
            year={year} month={month} days={days} scoreDays={scoreDays}
            toggleCell={toggleCell} getCell={getCell} habitDone={habitDone} dayTotal={dayTotal} />
        )}
        {tab === "task" && (
          <TaskPage key={`${activeId}:${mk}`} tasks={monthTasks} setTasks={setMonthTasks} updateTask={updateTask}
            year={year} month={month} days={days} jumpDay={jumpDay} />
        )}
        {tab === "dash" && (
          <DashPage habits={habits} completions={completions} tasks={allTasks}
            year={year} month={month} days={days} />
        )}
        {tab === "calendar" && <CalendarPage key={`${activeId}:${calendarDate}`} events={calendarEvents} onChange={changeCalendar} initialDate={calendarDate} />}
        {tab === "year" && (
          <YearPage habits={habits} completions={completions} year={year} />
        )}
        {tab === "review" && (
          <ReviewPage key={`${activeId}:${reviewRevision}`} habits={habits} completions={completions} tasks={allTasks}
            year={year} month={month} activeId={activeId} />
        )}
      </main>
    </div>
  );
}
