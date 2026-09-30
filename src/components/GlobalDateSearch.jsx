import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { C, MONTHS } from "../constants";
import { dim, mkey, ordinal, weekStart, monthLabel } from "../utils";
import CalendarPicker from "./CalendarPicker";
import DayRow from "./DayRow";
import HoverCard from "./HoverCard";

export default function GlobalDateSearch({ allTasks, onClose, onJump }) {
  const today = new Date().toDateString();
  const now = useMemo(() => new Date(today), [today]);
  const [query,       setQuery]       = useState("");
  const [cursor,      setCursor]      = useState(0);
  const [tab,         setTab]         = useState("week");
  const [hoveredItem, setHoveredItem] = useState(null);
  const inputRef     = useRef(null);
  const listRef      = useRef(null);
  const tooltipElRef = useRef(null);

  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 60); }, []);
  useEffect(() => {
    if (!listRef.current) return;
    const items = listRef.current.querySelectorAll("[data-item]");
    if (items[cursor]) items[cursor].scrollIntoView({ block: "nearest" });
  }, [cursor]);

  /* ── Build day objects (memoized) ── */
  const allDays = useMemo(() => {
    const monthKeys = new Set(Object.keys(allTasks));
    monthKeys.add(mkey(now.getFullYear(), now.getMonth()));
    const monday = weekStart(now);
    const nextMonday = new Date(monday); nextMonday.setDate(monday.getDate() + 7);
    const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
    monthKeys.add(mkey(monday.getFullYear(), monday.getMonth()));
    monthKeys.add(mkey(sunday.getFullYear(), sunday.getMonth()));
    const days = [];
    for (const mk2 of monthKeys) {
      const parts = mk2.split("-");
      const y = parseInt(parts[0]); const m = parseInt(parts[1]);
      const d2 = dim(y, m);
      const monthTasks = allTasks[mk2] || [];
      for (let d = 1; d <= d2; d++) {
        const dtasks  = monthTasks.filter(t => t.num === d && t.task.trim());
        const date    = new Date(y, m, d);
        const dow     = date.toLocaleDateString("en", { weekday: "long" });
        const dowS    = date.toLocaleDateString("en", { weekday: "short" });
        const isToday = now.getFullYear() === y && now.getMonth() === m && now.getDate() === d;
        const isFuture = date > now;
        const isPast   = date < new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const doneC   = dtasks.filter(t => t.status === "✅ Done").length;
        const pct     = dtasks.length ? Math.round(doneC / dtasks.length * 100) : null;
        const ord     = ordinal(d);
        const isThisWeek = date >= monday && date < nextMonday;
        days.push({
          y, m, d, date, dow, dowS, isToday, isFuture, isPast, isThisWeek, ord, dtasks, doneC, pct,
          monthLabel: monthLabel(m, y),
        });
      }
    }
    days.sort((a, b) => a.date - b.date);
    return days;
  }, [allTasks, now]);

  const todayObj  = useMemo(() => allDays.find(x => x.isToday), [allDays]);
  const weekDays  = useMemo(() => allDays.filter(x => x.isThisWeek), [allDays]);
  const withTasks = useMemo(() => allDays.filter(x => x.dtasks.length > 0), [allDays]);
  const pending   = useMemo(() => withTasks.filter(x => !x.isPast && x.pct !== 100), [withTasks]);
  const overdue   = useMemo(() => withTasks.filter(x => x.isPast && x.pct !== 100), [withTasks]);

  const q = query.trim().toLowerCase();

  const queryResults = useMemo(() => {
    if (q === "") return [];
    return allDays.filter(({ d, dow, isToday, ord, dtasks, monthLabel }) => {
      if (q === "today" || q === "tod") return isToday;
      if (dow.toLowerCase().startsWith(q)) return true;
      if (/^\d+$/.test(q) && String(d) === q) return true;
      if (/^\d+$/.test(q) && String(d).startsWith(q)) return true;
      if (ord.toLowerCase().startsWith(q)) return true;
      if (monthLabel.toLowerCase().includes(q)) return true;
      if (dtasks.some(t => t.task.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [q, allDays]);

  const defaultList = useMemo(() => {
    if (q !== "") return queryResults;
    if (tab === "week") return weekDays;
    if (tab === "month") return allDays.filter(x => x.m === now.getMonth() && x.y === now.getFullYear());
    if (tab === "calendar") return [];
    return withTasks.slice(0, 40);
  }, [q, queryResults, tab, weekDays, allDays, withTasks, now]);

  const go = useCallback((item) => { onJump(item.y, item.m, item.d); onClose(); }, [onJump, onClose]);

  const onKey = useCallback((e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor(c => Math.min(c + 1, defaultList.length - 1)); }
    if (e.key === "ArrowUp")   { e.preventDefault(); setCursor(c => Math.max(c - 1, 0)); }
    if (e.key === "Enter" && defaultList[cursor]) { e.preventDefault(); go(defaultList[cursor]); }
    if (e.key === "Escape") onClose();
  }, [defaultList, cursor, go, onClose]);

  const onRowMouseMove = useCallback((e) => {
    const el = tooltipElRef.current;
    if (!el) return;
    const TW = 270, TH = 290, vw = window.innerWidth, vh = window.innerHeight;
    let x = e.clientX + 18, y = e.clientY + 14;
    if (x + TW > vw - 12) x = e.clientX - TW - 14;
    if (y + TH > vh - 12) y = e.clientY - TH - 10;
    el.style.left = x + "px";
    el.style.top  = y + "px";
    el.style.opacity = "1";
  }, []);

  const onRowEnter = useCallback((item) => { setHoveredItem(item); }, []);
  const onRowLeave = useCallback(() => {
    setHoveredItem(null);
    if (tooltipElRef.current) tooltipElRef.current.style.opacity = "0";
  }, []);

  return (
    <>
      <div className="modal-overlay" style={{ paddingTop: 68, alignItems: "flex-start" }}
        onMouseDown={e => e.target === e.currentTarget && onClose()}>

        <div className="gds-panel" role="dialog" aria-modal="true" aria-label="Date search">
          {/* Search input */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "15px 20px",
            borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            <span style={{ fontSize: 18, color: C.neon, flexShrink: 0 }}>🗓</span>
            <input ref={inputRef} value={query}
              onChange={e => { setQuery(e.target.value); setCursor(0); if (tab === "calendar") setTab("week"); }}
              onKeyDown={onKey}
              placeholder="Search by day, date, weekday, month, or task keyword…"
              aria-label="Search dates"
              style={{ flex: 1, background: "transparent", border: "none", color: C.white, fontSize: 14,
                outline: "none", fontFamily: "'DM Sans',sans-serif" }} />
            {query
              ? <button onClick={() => { setQuery(""); setCursor(0); }} style={{ background: C.deep, border: `1px solid ${C.border}`, color: C.gray, cursor: "pointer", fontSize: 12, padding: "3px 8px", borderRadius: 6, fontFamily: "inherit" }}>✕ Clear</button>
              : <kbd style={{ background: C.deep, color: C.lgray, border: `1px solid ${C.border}`, borderRadius: 6, padding: "3px 8px", fontSize: 10, fontFamily: "monospace", flexShrink: 0 }}>ESC</kbd>}
          </div>

          {/* Quick access row */}
          {!query && (
            <div style={{ padding: "11px 20px", borderBottom: `1px solid ${C.border}`, flexShrink: 0,
              display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {todayObj && (
                <button onMouseDown={() => go(todayObj)}
                  onMouseMove={onRowMouseMove} onMouseEnter={() => onRowEnter(todayObj)} onMouseLeave={onRowLeave}
                  style={{ display: "flex", alignItems: "center", gap: 6, background: C.purple, color: C.white,
                    border: `1px solid ${C.purp2}`, borderRadius: 8, padding: "6px 12px",
                    fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
                    boxShadow: `0 0 14px ${C.purple}55` }}>
                  📅 Today — {todayObj.dow.slice(0, 3)} {todayObj.d}
                </button>
              )}
              {pending.length > 0 && (
                <button onClick={() => setTab("all")}
                  style={{ display: "flex", alignItems: "center", gap: 5, background: "#2D1B00", color: C.orange,
                    border: `1px solid ${C.orange}44`, borderRadius: 8, padding: "6px 12px",
                    fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                  ⏳ {pending.length} pending
                </button>
              )}
              {overdue.length > 0 && (
                <button onClick={() => setTab("all")}
                  style={{ display: "flex", alignItems: "center", gap: 5, background: "#3D0F0F", color: C.red,
                    border: `1px solid ${C.red}44`, borderRadius: 8, padding: "6px 12px",
                    fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                  ❗ {overdue.length} overdue
                </button>
              )}
              <div style={{ display: "flex", gap: 5, marginLeft: 4, flexWrap: "wrap" }}>
                {weekDays.map(item => {
                  const isT = item.isToday;
                  return (
                    <button key={item.d} onMouseDown={() => go(item)}
                      onMouseMove={onRowMouseMove} onMouseEnter={() => onRowEnter(item)} onMouseLeave={onRowLeave}
                      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1,
                        background: isT ? C.purple : C.deep, color: isT ? C.gold : C.off,
                        border: `1px solid ${isT ? C.purp2 : C.border}`, borderRadius: 8,
                        padding: "5px 9px", fontSize: 10, cursor: "pointer", fontFamily: "inherit", minWidth: 42 }}>
                      <span style={{ fontSize: 8, color: isT ? C.neon : C.lgray, letterSpacing: .5 }}>{item.dowS.toUpperCase()}</span>
                      <span style={{ fontSize: 14, fontWeight: 700 }}>{item.d}</span>
                      {item.dtasks.length > 0 && <span style={{ width: 4, height: 4, borderRadius: "50%", background: item.pct === 100 ? C.lime : C.neon }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab bar */}
          <div style={{ display: "flex", gap: 0, borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            {[
              { id: "week",     label: "📅 This Week" },
              { id: "month",    label: "🗓 This Month" },
              { id: "all",      label: `📋 All (${withTasks.length})` },
              { id: "calendar", label: "📆 Calendar" },
            ].map(t => (
              <button key={t.id} onClick={() => { setTab(t.id); setQuery(""); setCursor(0); }}
                role="tab"
                aria-selected={tab === t.id}
                style={{
                  flex: 1, padding: "9px 8px",
                  background: tab === t.id ? "rgba(106,13,173,.18)" : "transparent",
                  color: tab === t.id ? C.gold : C.gray,
                  borderBottom: tab === t.id ? `2px solid ${C.gold}` : "2px solid transparent",
                  border: "none", fontSize: 10, fontWeight: tab === t.id ? 700 : 400,
                  cursor: "pointer", fontFamily: "inherit", letterSpacing: .3,
                  transition: "all .15s", whiteSpace: "nowrap",
                }}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Body */}
          <div ref={listRef} style={{ overflowY: "auto", flex: 1 }} role="listbox">
            {tab === "calendar" && !query && (
              <CalendarPicker allDays={allDays} onSelect={go} initYear={now.getFullYear()} initMonth={now.getMonth()} />
            )}
            {tab !== "calendar" && q !== "" && queryResults.length === 0 && (
              <div style={{ padding: "48px 20px", textAlign: "center" }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>🔍</div>
                <div style={{ color: C.off, fontSize: 14, marginBottom: 6 }}>No results for "{q}"</div>
                <div style={{ color: C.gray, fontSize: 11 }}>Try a day number, weekday, month, or a task keyword</div>
              </div>
            )}
            {tab !== "calendar" && defaultList.length === 0 && q === "" && (
              <div style={{ padding: "48px 20px", textAlign: "center", color: C.gray, fontSize: 13 }}>
                {tab === "all" ? "No tasks added yet." : "No days in this period."}
              </div>
            )}
            {tab !== "calendar" && defaultList.map((item, idx) => (
              <DayRow key={`${item.y}-${item.m}-${item.d}`}
                item={item} idx={idx} cursor={cursor} query={query}
                onGo={go} onRowEnter={onRowEnter} onRowMove={onRowMouseMove} onRowLeave={onRowLeave} />
            ))}
          </div>

          {/* Footer */}
          <div style={{ padding: "7px 20px", borderTop: `1px solid ${C.border}`,
            display: "flex", gap: 12, alignItems: "center", flexShrink: 0, flexWrap: "wrap" }}>
            <span style={{ fontSize: 10, color: C.lgray }}>↑↓ navigate</span>
            <span style={{ fontSize: 10, color: C.lgray }}>Enter jump</span>
            <span style={{ fontSize: 10, color: C.lgray }}>Esc close</span>
            {tab !== "calendar" && <span style={{ fontSize: 10, color: C.lgray }}>· Hover for details</span>}
            <span style={{ marginLeft: "auto", fontSize: 10, color: C.gray }}>
              {tab === "calendar" ? `${MONTHS[now.getMonth()]} ${now.getFullYear()}` : `${defaultList.length} day${defaultList.length !== 1 ? "s" : ""}`}
            </span>
          </div>
        </div>
      </div>

      <HoverCard ref={tooltipElRef} item={hoveredItem} />
    </>
  );
}
