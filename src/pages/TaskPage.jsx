import { useState, useEffect, useRef } from "react";
import { C, TASK_CATS, TASK_PRIS, TASK_STATS } from "../constants";
import ConfirmModal from "../components/ConfirmModal";
import CtxMenu from "../components/CtxMenu";
import Dropdown from "../components/Dropdown";

export default function TaskPage({ tasks, setTasks, updateTask, year, month, days, jumpDay }) {
  const [ctx, setCtx] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [confirm, setConfirm] = useState(null);
  const [searchQ, setSearchQ] = useState("");
  const [bulkMenu, setBulkMenu] = useState(null);
  const [bulkConfirm, setBulkConfirm] = useState(null);
  const [expandNotes, setExpandNotes] = useState(new Set());
  const dragRef = useRef(false), dragAddRef = useRef(true);
  const overlayRef = useRef(null), badgeRef = useRef(null);

  useEffect(() => {
    const h = () => setBulkMenu(null);
    const stop = () => { dragRef.current = false; if (overlayRef.current) overlayRef.current.style.display = "none"; if (badgeRef.current) badgeRef.current.style.display = "none"; };
    window.addEventListener("mousedown", h);
    window.addEventListener("mouseup", stop);
    return () => { window.removeEventListener("mousedown", h); window.removeEventListener("mouseup", stop); };
  }, []);

  const now = new Date();
  const todayNum = now.getFullYear() === year && now.getMonth() === month ? now.getDate() : 1;
  const [activeDayPage, setActiveDayPage] = useState(todayNum);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (jumpDay?.y === year && jumpDay?.m === month) setActiveDayPage(jumpDay.d); }, [jumpDay, year, month]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSelected(new Set()); setSelectMode(false); }, [activeDayPage]);

  const grouped = {};
  tasks.forEach(t => { if (t.num <= days && t.task?.trim()) { if (!grouped[t.num]) grouped[t.num] = []; grouped[t.num].push(t); } });
  const emptyTasks = tasks.filter(t => !t.task?.trim());
  const counts = TASK_STATS.map(s => ({ ...s, count: tasks.filter(t => t.status === s.label && t.num <= days && t.task?.trim()).length }));

  const addTask = (dn) => {
    const maxId = tasks.reduce((m, t) => Math.max(m, t.id), -1);
    setTasks(p => [...p, { id: maxId + 1, num: dn, slot: (grouped[dn]?.length || 0) + 1, task: "", category: TASK_CATS[0], priority: TASK_PRIS[2].label, time: "60 min", status: TASK_STATS[0].label, notes: "" }]);
  };
  const deleteTasks = (ids) => { const s = new Set(ids); setTasks(p => p.filter(t => !s.has(t.id))); };
  const requestDeleteTasks = (ids) => {
    const names = ids.map(id => { const found = tasks.find(t2 => t2.id === id); return found ? (found.task || "(unnamed)") : "(task)"; });
    setConfirm({ ids, names });
  };
  const confirmDeleteTasks = () => { deleteTasks(confirm.ids); setSelected(new Set()); setSelectMode(false); setConfirm(null); };
  const toggleSelect = (id) => setSelected(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const priOpts = TASK_PRIS.map(p => ({ v: p.label, l: p.label, c: p.col }));
  const catOpts = TASK_CATS.map(c => ({ v: c, l: c }));
  const statOpts = TASK_STATS.map(s => ({ v: s.label, l: s.label, c: s.fg }));

  const PS = 7, allDN = Array.from({ length: days }, (_, i) => i + 1);
  const ai = allDN.indexOf(activeDayPage);
  const ps = Math.max(0, Math.min(ai - Math.floor(PS / 2), days - PS));
  const pageDays = allDN.slice(ps, ps + PS);

  const allADT = [...(grouped[activeDayPage] || []), ...emptyTasks.filter(t => t.num === activeDayPage)];
  const dayTasks = allADT.filter(t => !searchQ || t.task?.toLowerCase().includes(searchQ.toLowerCase()) || t.category?.toLowerCase().includes(searchQ.toLowerCase()));
  const doneC = dayTasks.filter(t => t.status === "✅ Done").length;
  const dd = new Date(year, month, activeDayPage);
  const dLabel = dd.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });

  // nav button style (stays inline — fully dynamic disabled state)
  const nb = { background: C.deep, color: C.off, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 14px", fontSize: 16, cursor: "pointer", fontFamily: "inherit", transition: "all .15s" };

  return (
    <div>
      {confirm && <ConfirmModal title="DELETE TASKS?" message={`Delete ${confirm.ids.length} task${confirm.ids.length > 1 ? "s" : ""}?`} details={confirm.names} onConfirm={confirmDeleteTasks} onCancel={() => setConfirm(null)} />}
      {ctx && <CtxMenu x={ctx.x} y={ctx.y} onClose={() => setCtx(null)} items={[{ icon: "🗑", label: "Delete Task", col: C.red, action: () => requestDeleteTasks([ctx.id]) }]} />}

      <div className="page-title" style={{ marginBottom: 6 }}>TASK TRACKER</div>
      <div className="page-subtitle" style={{ marginBottom: 18 }}>Click any field to edit · Right-click for options · Use 📋 to toggle notes</div>

      {/* Status counts */}
      <div className="task-status-bar">
        {counts.map(s => (
          <div key={s.label} className="task-status-card" style={{ background: s.bg }}>
            <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 24, color: s.fg, lineHeight: 1 }}>{s.count}</span>
            <span style={{ color: s.fg, fontSize: 10, fontWeight: 600 }}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* Day Navigator */}
      <div className="card task-nav-container" style={{ marginBottom: 16 }}>
        <div className="task-nav-row">
          <button style={{ ...nb, fontSize: 12, padding: "5px 11px" }} disabled={activeDayPage <= 1} onClick={() => setActiveDayPage(d => Math.max(1, d - 7))}>«</button>
          <button style={{ ...nb, padding: "5px 13px" }} disabled={activeDayPage <= 1} onClick={() => setActiveDayPage(d => Math.max(1, d - 1))}>‹</button>
          <div className="task-nav-days-strip">
            {pageDays.map(d => {
              const a = d === activeDayPage, ht = !!grouped[d], da = ht && grouped[d].every(t => t.status === "✅ Done");
              const dow = new Date(year, month, d).toLocaleDateString("en", { weekday: "short" });
              return (
                <div key={d} onClick={() => setActiveDayPage(d)}
                  className="task-nav-day-btn"
                  style={{
                    borderRadius: 8, border: `1px solid ${a ? C.purp2 : C.border}`,
                    background: a ? C.purple : C.deep, color: a ? C.gold : C.off,
                    fontSize: 11, fontWeight: a ? 700 : 400, cursor: "pointer", fontFamily: "inherit",
                    boxShadow: a ? `0 0 12px ${C.purple}80` : "none",
                    borderTop: da ? `2px solid ${C.lime}` : a ? `2px solid ${C.gold}` : "2px solid transparent",
                  }}>
                  <span className="task-nav-day-dow" style={{ color: a ? C.gold : C.gray }}>{dow.toUpperCase()}</span>
                  <span className="task-nav-day-dom" style={{ color: a ? C.gold : C.off }}>{d}</span>
                  {ht
                    ? <div className="task-nav-day-dot" style={{ background: da ? C.lime : C.neon }} />
                    : <div style={{ width: 5, height: 5 }} />}
                </div>
              );
            })}
          </div>
          <button style={{ ...nb, padding: "5px 13px" }} disabled={activeDayPage >= days} onClick={() => setActiveDayPage(d => Math.min(days, d + 1))}>›</button>
          <button style={{ ...nb, fontSize: 12, padding: "5px 11px" }} disabled={activeDayPage >= days} onClick={() => setActiveDayPage(d => Math.min(days, d + 7))}>»</button>
          {now.getFullYear() === year && now.getMonth() === month && activeDayPage !== now.getDate() && (
            <button onClick={() => setActiveDayPage(now.getDate())} className="btn-primary" style={{ padding: "6px 12px", fontSize: 10 }}>TODAY</button>
          )}
        </div>
      </div>

      <div ref={overlayRef} className="ms-sel-drag-overlay" />
      <div ref={badgeRef} className="ms-sel-badge">{selected.size} selected</div>

      {/* Search + Select */}
      <div style={{ display: "flex", gap: 10, marginBottom: selectMode ? 6 : 14, alignItems: "center", flexWrap: "wrap" }}>
        <div className={`search-box${searchQ ? " active" : ""}`}>
          <span style={{ color: searchQ ? C.neon : C.gray, fontSize: 13 }}>🔎</span>
          <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Filter tasks…" className="search-input" />
          {searchQ && <button onClick={() => setSearchQ("")} style={{ background: "none", border: "none", color: C.gray, cursor: "pointer", fontSize: 13, padding: 0 }}>✕</button>}
        </div>
        {selectMode ? (<>
          <span style={{ fontSize: 11, color: C.neon, fontWeight: 600 }}>{selected.size} selected</span>
          <button onClick={() => setSelected(new Set(dayTasks.map(t => t.id)))} className="btn-icon">All</button>
          <button onClick={() => { if (selected.size) requestDeleteTasks([...selected]); }} disabled={!selected.size} className="btn-danger" style={{ padding: "7px 14px", fontSize: 12 }}>🗑 Delete ({selected.size})</button>
          <button onClick={() => { setSelectMode(false); setSelected(new Set()); }} className="btn-icon">✕</button>
        </>) : <button onClick={() => setSelectMode(true)} className="btn-icon">☑ Select</button>}
      </div>

      {bulkConfirm && (
        <div className="modal-overlay">
          <div style={{ background: "#1C1C2E", border: `1px solid ${C.red}`, borderRadius: 16, padding: "28px 32px", maxWidth: 400, width: "100%", textAlign: "center", boxShadow: "0 20px 60px rgba(0,0,0,.9)" }}>
            <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 20, color: C.white, letterSpacing: 1.5, marginBottom: 10 }}>CONFIRM DELETE</div>
            <div style={{ fontSize: 12, color: C.gray, marginBottom: 20 }}>{bulkConfirm.msg}</div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
              <button onClick={() => setBulkConfirm(null)} className="btn-icon">Cancel</button>
              <button onClick={() => { bulkConfirm.action(); setBulkConfirm(null); }} style={{ background: "#7f1d1d", color: C.red, border: `1px solid ${C.red}`, borderRadius: 8, padding: "8px 20px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Task list */}
      <div className="card" style={{ overflow: "visible" }}>
        <div className="task-list-header">
          <div className="task-list-header-title">{dLabel}</div>
          <div className="task-list-header-done">
            <span className="task-list-header-done-text" style={{ color: doneC === dayTasks.length && dayTasks.length > 0 ? C.lime : C.gray }}>{doneC}/{dayTasks.length} done</span>
            <button onClick={() => addTask(activeDayPage)} className="btn-primary" style={{ padding: "4px 12px", fontSize: 11, borderRadius: 7 }}>＋ Add</button>
            {dayTasks.length > 0 && (
              <div style={{ position: "relative" }}>
                <button onClick={() => setBulkMenu(bulkMenu ? null : activeDayPage)} style={{ background: C.deep, color: C.gray, border: `1px solid ${C.border}`, borderRadius: 7, padding: "4px 9px", fontSize: 13, cursor: "pointer", lineHeight: 1 }}>⋯</button>
                {bulkMenu && (
                  <div className="task-list-bulk-menu">
                    {[
                      { l: "🗑 Delete all — today", c: C.red, a: () => { setBulkConfirm({ msg: `Delete all tasks on day ${activeDayPage}?`, action: () => deleteTasks(tasks.filter(t => t.num === activeDayPage && t.task?.trim()).map(t => t.id)) }); setBulkMenu(null); } },
                      { l: "✅ Clear completed", c: C.lime, a: () => { setBulkConfirm({ msg: "Remove all completed tasks?", action: () => deleteTasks(tasks.filter(t => t.num === activeDayPage && t.status === "✅ Done").map(t => t.id)) }); setBulkMenu(null); } },
                    ].map((item, i) => (
                      <div key={i} onClick={item.a} className="task-list-bulk-menu-item" style={{ color: item.c }}>{item.l}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {dayTasks.length === 0 && allADT.length === 0 && (
          <div className="task-empty-state">
            <div className="task-empty-icon">📋</div>
            <div className="task-empty-text">No tasks yet</div>
            <button onClick={() => addTask(activeDayPage)} className="btn-primary" style={{ padding: "10px 24px", fontSize: 13 }}>＋ Add First Task</button>
          </div>
        )}

        {dayTasks.map((task, ti) => {
          const st = TASK_STATS.find(s => s.label === task.status) || TASK_STATS[0];
          const priCol = TASK_PRIS.find(p => p.label === task.priority)?.col || C.off;
          const isSel = selected.has(task.id);
          const notesOpen = expandNotes.has(task.id);
          const rowBg = isSel ? "#1E1035" : ti % 2 === 0 ? C.card : C.panel;
          return (
            <div key={task.id}>
              <div className={`ms-sel-row task-item-row${isSel ? " is-selected" : ""}`}
                onContextMenu={e => { e.preventDefault(); setCtx({ x: e.clientX, y: e.clientY, id: task.id }); }}
                onMouseDown={e => { if (!selectMode || e.button !== 0) return; e.preventDefault(); dragRef.current = true; dragAddRef.current = !selected.has(task.id); setSelected(p => { const n = new Set(p); dragAddRef.current ? n.add(task.id) : n.delete(task.id); return n; }); }}
                onMouseEnter={() => { if (!selectMode || !dragRef.current) return; setSelected(p => { const n = new Set(p); dragAddRef.current ? n.add(task.id) : n.delete(task.id); return n; }); }}
                style={{
                  gridTemplateColumns: `${selectMode ? "38px " : ""}28px 1fr 140px 100px 70px 36px 140px`,
                  background: rowBg,
                  cursor: selectMode ? "pointer" : "context-menu",
                }}>
                {selectMode && (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", borderRight: `1px solid ${C.border}` }}>
                    <div style={{ width: 18, height: 18, borderRadius: 5, border: `2px solid ${isSel ? C.neon : C.lgray}`, background: isSel ? C.neon : "transparent", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={e => { e.stopPropagation(); toggleSelect(task.id); }}>
                      {isSel && <span style={{ color: "#000", fontSize: 11, fontWeight: 900 }}>✓</span>}
                    </div>
                  </div>
                )}
                <div className="task-item-idx">{ti + 1}</div>
                <div className="task-item-input-cell">
                  <input value={task.task} onChange={e => updateTask(task.id, "task", e.target.value)} placeholder="Click to add task..."
                    className={`task-item-input${task.task ? " filled" : " empty"}`} />
                </div>
                <div className="task-item-dropdown-cell"><Dropdown value={task.priority} opts={priOpts} onChange={v => updateTask(task.id, "priority", v)} color={priCol} /></div>
                <div className="task-item-dropdown-cell"><Dropdown value={task.category} opts={catOpts} onChange={v => updateTask(task.id, "category", v)} color={C.off} /></div>
                <div className="task-item-time-cell">
                  <input value={task.time} onChange={e => updateTask(task.id, "time", e.target.value)} className="task-item-time-input" />
                </div>
                <div className="task-item-notes-toggle-cell">
                  <button className="task-notes-toggle" aria-label="Toggle notes" onClick={() => setExpandNotes(p => { const n = new Set(p); n.has(task.id) ? n.delete(task.id) : n.add(task.id); return n; })}>{notesOpen ? "📝" : "📋"}</button>
                </div>
                <div style={{ background: st.bg }}><Dropdown value={task.status} opts={statOpts} onChange={v => updateTask(task.id, "status", v)} color={st.fg} bg={st.bg} bold /></div>
              </div>
              {notesOpen && (
                <div className="task-item-notes-container" style={{ background: rowBg }}>
                  <textarea className="task-notes-area" value={task.notes || ""} onChange={e => updateTask(task.id, "notes", e.target.value)} placeholder="Add notes…" rows={2} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
