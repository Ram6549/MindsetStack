import { useState, useEffect, useRef } from "react";
import { C, DAY_LTRS } from "../constants";
import { habitName, habitAvoid, toHabitObj } from "../utils";
import ConfirmModal from "../components/ConfirmModal";
import CtxMenu from "../components/CtxMenu";

export default function HabitPage({ habits, setHabits, deleteHabits, year, month, days, scoreDays, toggleCell, getCell, habitDone, dayTotal }) {
  const [editing,    setEditing]    = useState(null);
  const [hov,        setHov]        = useState(null);
  const [ctx,        setCtx]        = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected,   setSelected]   = useState(new Set());
  const [confirm,    setConfirm]    = useState(null);
  const [searchQ,    setSearchQ]    = useState("");
  const dragRef    = useRef(false);
  const dragAddRef = useRef(true);
  const overlayRef = useRef(null);
  const badgeRef   = useRef(null);

  useEffect(() => {
    const stop = () => {
      dragRef.current = false;
      if (overlayRef.current) overlayRef.current.style.display = "none";
      if (badgeRef.current)   badgeRef.current.style.display   = "none";
    };
    window.addEventListener("mouseup", stop);
    return () => window.removeEventListener("mouseup", stop);
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setSelected(new Set());
    setSelectMode(false);
  }, [year, month]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const now    = new Date();
  const isCur  = year === now.getFullYear() && month === now.getMonth();
  const today  = now.getDate();
  const allDays = Array.from({ length: days }, (_, i) => i + 1);
  const isWE   = (d) => { const w = new Date(year, month, d).getDay(); return w === 0 || w === 6; };
  const dltr   = (d) => DAY_LTRS[new Date(year, month, d).getDay()];

  const filteredHabits = habits.map((h, i) => ({ h, i })).filter(({ h }) =>
    habitName(h).toLowerCase().includes(searchQ.toLowerCase())
  );
  const normalHabits = filteredHabits.filter(({ h }) => !habitAvoid(h));
  const avoidHabits  = filteredHabits.filter(({ h }) => habitAvoid(h));

  const cst = (hIdx, day) => {
    const v     = getCell(hIdx, day);
    const isT   = isCur && day === today;
    const avoid = habitAvoid(habits[hIdx]);
    if (avoid) {
      if (v === "done")   return { bg: "#3D0F0F", fg: C.red,  icon: "✗", bord: `1px solid ${C.red}` };
      if (v === "missed") return { bg: "#0d2e14", fg: C.lime, icon: "✓", bord: `1px solid ${C.lime}` };
      if (isT)            return { bg: "#1E1030", fg: C.neon, icon: "·", bord: `1px solid ${C.neon}` };
      return                     { bg: C.card,    fg: C.lime, icon: "○", bord: `1px solid ${C.border}` };
    }
    if (v === "done")   return { bg: C.green,  fg: C.bg,    icon: "✓", bord: `1px solid ${C.green}` };
    if (v === "missed") return { bg: C.red,    fg: C.white, icon: "✗", bord: `1px solid ${C.red}` };
    if (isT)            return { bg: "#1E1030", fg: C.neon,  icon: "·", bord: `1px solid ${C.neon}` };
    if (isWE(day))      return { bg: C.deep,   fg: C.lgray, icon: "",  bord: `1px solid ${C.border}` };
    return                     { bg: C.card,   fg: C.lgray, icon: "",  bord: `1px solid ${C.border}` };
  };

  const addHabit      = () => setHabits(p => [...p, { name: "🎯  New Habit", avoid: false }]);
  const addAvoidHabit = () => setHabits(p => [...p, { name: "🚫  Bad Habit to Avoid", avoid: true }]);

  const requestDelete = (indices) => {
    const names = indices.map(i => habitName(habits[i]));
    setConfirm({ indices, names });
  };
  const confirmDelete = () => {
    deleteHabits(confirm.indices);
    setSelected(new Set());
    setSelectMode(false);
    setConfirm(null);
  };
  const toggleSelect = (i) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };
  const toggleAvoid = (i) => {
    setHabits(p => p.map((h, idx) => idx === i ? { ...toHabitObj(h), avoid: !habitAvoid(h) } : h));
  };

  const renderSection = (label, sectionHabits, color) => {
    if (sectionHabits.length === 0) return null;
    return (
      <>
        <tr>
          {/* Sticky label cell — aligns with the sticky habit-name column */}
          <td style={{
            background: color + "22", padding: "5px 13px",
            borderBottom: `1px solid ${C.border}`,
            position: "sticky", left: 0, zIndex: 4, minWidth: 220,
          }}>
            <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 11, color, letterSpacing: 2 }}>
              {label}
            </span>
            {label.includes("AVOID") && (
              <span style={{ fontSize: 9, color: C.gray, marginLeft: 12, fontStyle: "italic" }}>
                ○ = clean day · ✓ = stayed clean · ✗ = relapsed
              </span>
            )}
          </td>
          {/* Filler spanning remaining columns */}
          <td colSpan={allDays.length + 3}
            style={{ background: color + "22", borderBottom: `1px solid ${C.border}` }} />
        </tr>
        {sectionHabits.map(({ h, i: hIdx }) => {
          const done = habitDone(hIdx);
          const p    = scoreDays > 0 ? Math.round(done / scoreDays * 100) : 0;
          const rowBg = hIdx % 2 === 0 ? C.card : C.panel;
          const avoid = habitAvoid(h);
          const isSelected = selected.has(hIdx);

          // Progress bar gradient (dynamic, stays inline)
          const barBg = avoid
            ? (p >= 80 ? `linear-gradient(90deg,${C.green},${C.lime})` : p >= 50 ? C.orange : C.red)
            : (p >= 80 ? `linear-gradient(90deg,${C.green},${C.lime})` : p >= 50 ? `linear-gradient(90deg,${C.purple},${C.neon})` : C.purp2);

          return (
            <tr key={hIdx}
              className={`ms-sel-row${isSelected ? " is-selected" : ""}`}
              onContextMenu={e => { e.preventDefault(); setCtx({ x: e.clientX, y: e.clientY, idx: hIdx }); }}
              onMouseDown={e => {
                if (!selectMode || e.button !== 0) return;
                e.preventDefault();
                dragRef.current = true;
                dragAddRef.current = !selected.has(hIdx);
                setSelected(prev => { const n = new Set(prev); dragAddRef.current ? n.add(hIdx) : n.delete(hIdx); return n; });
              }}
              onMouseEnter={e => {
                if (!selectMode || !dragRef.current) return;
                setSelected(prev => { const n = new Set(prev); dragAddRef.current ? n.add(hIdx) : n.delete(hIdx); return n; });
                if (badgeRef.current) { badgeRef.current.style.display = "block"; badgeRef.current.style.left = (e.clientX + 14) + "px"; badgeRef.current.style.top = (e.clientY - 12) + "px"; }
              }}
              onMouseMove={e => {
                if (!selectMode || !dragRef.current) return;
                if (badgeRef.current) { badgeRef.current.style.left = (e.clientX + 14) + "px"; badgeRef.current.style.top = (e.clientY - 12) + "px"; }
              }}
              style={{ cursor: selectMode ? "pointer" : "default" }}
            >
              <td className="habit-td-name ms-row-left"
                style={{ background: isSelected ? "#1E1035" : rowBg }}>
                <div className="habit-name-box">
                  {selectMode && (
                    <div className={`habit-checkbox${isSelected ? " selected" : ""}`}
                      onClick={e => { e.stopPropagation(); toggleSelect(hIdx); }}>
                      {isSelected && <span className="habit-checkbox-check">✓</span>}
                    </div>
                  )}
                  {editing === hIdx ? (
                    <input autoFocus value={habitName(h)}
                      onChange={e => setHabits(p => p.map((hh, ii) => ii === hIdx ? { ...toHabitObj(hh), name: e.target.value } : hh))}
                      onBlur={() => setEditing(null)}
                      onKeyDown={e => e.key === "Enter" && setEditing(null)}
                      style={{ background: "transparent", border: `1px solid ${C.neon}`, color: C.white,
                        fontSize: 12, padding: "2px 6px", borderRadius: 4, outline: "none",
                        width: "100%", fontFamily: "'DM Sans',sans-serif" }} />
                  ) : (
                    <div onClick={() => setEditing(hIdx)} title="Click to rename · Right-click for options"
                      className={`habit-label-text${avoid ? " avoid" : ""}`}>
                      {avoid && <span className="habit-badge-avoid">AVOID</span>}
                      <span>{habitName(h)}</span>
                      <span className="habit-rename-icon">✎</span>
                    </div>
                  )}
                </div>
              </td>
              {allDays.map(day => {
                const st = cst(hIdx, day);
                const hk = `${hIdx}-${day}`;
                const isH = hov === hk;
                return (
                  <td key={day} className="habit-td-cell">
                    <button
                      onClick={() => toggleCell(hIdx, day)}
                      onMouseEnter={() => setHov(hk)}
                      onMouseLeave={() => setHov(null)}
                      aria-label={`${habitName(h)}, day ${day}`}
                      className={`habit-cell-btn${isH ? " hovering" : " base-cell"}`}
                      style={{
                        background: isH && !st.icon ? "#2D1B4E" : st.bg,
                        border: st.bord,
                        color: st.fg,
                        transform: isH ? "scale(1.18)" : "scale(1)",
                        zIndex: isH ? 2 : 1,
                      }}>
                      {st.icon}
                    </button>
                  </td>
                );
              })}
              <td className="habit-td-stat-done" style={{ background: rowBg }}>
                <span style={{ fontWeight: 700, color: done > 0 ? C.white : C.gray, fontSize: 13 }}>{done}</span>
              </td>
              <td className="habit-td-stat-pct" style={{ background: rowBg }}>
                <span style={{ fontWeight: 700, color: p >= 80 ? C.lime : p >= 50 ? C.gold : C.gray, fontSize: 11 }}>{p}%</span>
              </td>
              <td className="habit-td-progress" style={{ background: rowBg }}>
                <div className="habit-bar-container">
                  <div className="habit-bar-fill" style={{ width: `${p}%`, background: barBg }} />
                </div>
              </td>
            </tr>
          );
        })}
      </>
    );
  };

  return (
    <div>
      {confirm && (
        <ConfirmModal
          title="DELETE HABITS?"
          message={`This will permanently delete ${confirm.indices.length} habit${confirm.indices.length > 1 ? "s" : ""} and ALL their tracking data across every month. This cannot be undone.`}
          details={confirm.names}
          onConfirm={confirmDelete}
          onCancel={() => setConfirm(null)}
        />
      )}
      {ctx && (
        <CtxMenu x={ctx.x} y={ctx.y} onClose={() => setCtx(null)} items={[
          { icon: "✎", label: "Rename", col: C.neon, action: () => setEditing(ctx.idx) },
          { icon: habitAvoid(habits[ctx.idx]) ? "💪" : "🚫",
            label: habitAvoid(habits[ctx.idx]) ? "Make Normal Habit" : "Make Avoid Habit",
            col: C.orange, action: () => toggleAvoid(ctx.idx) },
          { divider: true },
          { icon: "🗑", label: "Delete Habit", col: C.red, action: () => requestDelete([ctx.idx]) },
        ]} />
      )}

      <div style={{ display: "flex", alignItems: "flex-end", marginBottom: 14, gap: 14, flexWrap: "wrap" }}>
        <div>
          <div className="page-title">HABIT TRACKER</div>
          <div className="page-subtitle" style={{ marginTop: 4 }}>Click cell → ✓ Done → ✗ Missed → Clear · Click name to rename · Right-click for options</div>
        </div>
        <div style={{ display: "flex", gap: 8, marginLeft: "auto", flexWrap: "wrap", alignItems: "center" }}>
          {[{ bg: C.green, fg: C.bg, t: "✓ Done" }, { bg: C.red, fg: C.white, t: "✗ Missed" }, { bg: C.gold, fg: C.bg, t: "⭐ Perfect" }, { bg: "#1E1030", fg: C.neon, t: "· Today" }].map(k => (
            <div key={k.t} className="habit-legend">
              <div className="habit-legend-box" style={{ background: k.bg, color: k.fg }}>{k.t.split(" ")[0]}</div>
              <span style={{ color: C.gray }}>{k.t.split(" ").slice(1).join(" ")}</span>
            </div>
          ))}
          <button onClick={addHabit} className="btn-primary">＋ Habit</button>
          <button onClick={addAvoidHabit} className="btn-danger" style={{ border: `1px solid ${C.red}` }}>🚫 Avoid Habit</button>
        </div>
      </div>

      <div ref={overlayRef} className="ms-sel-drag-overlay" />
      <div ref={badgeRef}   className="ms-sel-badge">{selected.size} selected</div>

      <div style={{ display: "flex", gap: 10, marginBottom: selectMode ? 6 : 14, alignItems: "center", flexWrap: "wrap" }}>
        <div className={`search-box${searchQ ? " active" : ""}`}>
          <span style={{ color: searchQ ? C.neon : C.gray, fontSize: 14 }}>🔍</span>
          <input value={searchQ} onChange={e => setSearchQ(e.target.value)}
            placeholder="Search habits…" className="search-input" />
          {searchQ && <button onClick={() => setSearchQ("")}
            style={{ background: "none", border: "none", color: C.gray, cursor: "pointer", fontSize: 14, padding: 0 }}>✕</button>}
        </div>
        {selectMode ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(168,85,247,.12)",
              border: `1px solid ${C.purp2}`, borderRadius: 8, padding: "7px 14px", fontSize: 11, color: C.neon, fontWeight: 600 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.neon, display: "inline-block", boxShadow: `0 0 6px ${C.neon}` }} />
              {selected.size} selected
            </div>
            <button onClick={() => setSelected(new Set(filteredHabits.map(({ i }) => i)))} className="btn-icon">Select All</button>
            <button onClick={() => { if (selected.size > 0) requestDelete([...selected]); }}
              disabled={selected.size === 0}
              style={{ background: selected.size > 0 ? "#7f1d1d" : C.deep, color: selected.size > 0 ? C.red : C.gray,
                border: `1px solid ${selected.size > 0 ? C.red : C.border}`, borderRadius: 8,
                padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: selected.size > 0 ? "pointer" : "default", fontFamily: "inherit" }}>
              🗑 Delete ({selected.size})
            </button>
            <button onClick={() => { setSelectMode(false); setSelected(new Set()); }} className="btn-icon" style={{ color: C.gray }}>✕ Cancel</button>
          </>
        ) : (
          <button onClick={() => setSelectMode(true)} className="btn-icon">☑ Select</button>
        )}
      </div>

      {selectMode && (
        <div className="ms-sel-mode-banner">
          <span style={{ fontSize: 14 }}>☑</span>
          <span>SELECT MODE — click or drag across rows to select · click again to deselect</span>
          {selected.size > 0 && <span style={{ marginLeft: "auto", color: C.gold }}>{selected.size} of {filteredHabits.length} selected</span>}
        </div>
      )}

      <div className="habit-table-wrapper">
        <table className="habit-table-el">
          <thead>
            <tr>
              <th className="habit-th-head">HABIT</th>
              {allDays.map(d => (
                <th key={d} className={`habit-th-day${isCur && d === today ? " today" : isWE(d) ? " weekend" : ""}`}
                  style={{ background: isCur && d === today ? C.purp2 : isWE(d) ? C.deep : C.purple }}>
                  <div className={`habit-day-num${isCur && d === today ? " today" : isWE(d) ? " weekend" : ""}`}>{d}</div>
                  <div className={`habit-day-ltr${isCur && d === today ? " today" : ""}`}>{dltr(d)}</div>
                </th>
              ))}
              <th className="habit-th-stat done">DONE</th>
              <th className="habit-th-stat">SCORE</th>
              <th className="habit-th-progress">PROGRESS</th>
            </tr>
          </thead>
          <tbody>
            {renderSection("✅ HABITS TO BUILD", normalHabits, C.neon)}
            {renderSection("🚫 HABITS TO AVOID", avoidHabits, C.orange)}
            <tr>
              <td className="habit-total-row">DAILY TOTAL</td>
              {allDays.map(day => {
                const tot = dayTotal(day), perf = tot === habits.length && tot > 0;
                return (
                  <td key={day} className="habit-total-cell">
                    <span className={`habit-total-val${perf ? " perfect" : ""}`}
                      style={{ color: perf ? C.bg : tot >= 7 ? C.lime : tot > 0 ? C.white : C.gray }}>
                      {tot > 0 ? tot : "·"}
                    </span>
                  </td>
                );
              })}
              <td colSpan={3} style={{ padding: "5px 12px", background: C.purple }}>
                <span style={{ color: C.gray, fontSize: 9, fontStyle: "italic" }}>⭐ Gold = perfect day</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {filteredHabits.length === 0 && (
        <div style={{ textAlign: "center", padding: "32px", color: C.gray, fontSize: 13 }}>
          No habits match "{searchQ}"
        </div>
      )}
    </div>
  );
}
