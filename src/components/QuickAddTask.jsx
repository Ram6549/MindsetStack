import { useState, useEffect, useRef } from "react";
import { C, TASK_CATS, TASK_PRIS } from "../constants";

export default function QuickAddTask({ year, month, days, onAdd, onClose }) {
  const now = new Date();
  const defaultDay = year === now.getFullYear() && month === now.getMonth() ? now.getDate() : 1;
  const [mode,  setMode]  = useState("quick");
  const [text,  setText]  = useState("");
  const [bulk,  setBulk]  = useState("");
  const [day,   setDay]   = useState(defaultDay);
  const [cat,   setCat]   = useState(TASK_CATS[0]);
  const [pri,   setPri]   = useState(TASK_PRIS[2].label);
  const [time,  setTime]  = useState("60 min");
  const [added, setAdded] = useState(0);
  const inputRef = useRef(null);
  const bulkRef  = useRef(null);

  useEffect(() => {
    if (mode === "quick") inputRef.current?.focus();
    else bulkRef.current?.focus();
  }, [mode]);

  const monthName    = new Date(year, month, 1).toLocaleDateString("en", { month: "long" });
  const allDays      = Array.from({ length: days }, (_, i) => i + 1);
  const selectedDate = new Date(year, month, day).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });

  const handleAdd = () => {
    if (!text.trim()) { inputRef.current?.focus(); return; }
    onAdd({ text: text.trim(), day, cat, pri, time });
    setText("");
    setAdded(n => n + 1);
    setTimeout(() => setAdded(0), 1500);
    inputRef.current?.focus();
  };

  const handleBulkAdd = () => {
    const lines = bulk.split("\n").map(l => l.trim()).filter(Boolean);
    if (!lines.length) { bulkRef.current?.focus(); return; }
    lines.forEach(t => onAdd({ text: t, day, cat, pri, time }));
    setAdded(lines.length);
    setBulk("");
    setTimeout(() => setAdded(0), 2000);
    bulkRef.current?.focus();
  };

  const bulkLines = bulk.split("\n").filter(l => l.trim()).length;

  return (
    <div className="modal-overlay darker" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="qa-container">
        <div className="qa-header-bar" />
        <div className="qa-padding">
          {/* Header */}
          <div className="qa-header">
            <div className="qa-header-icon">✚</div>
            <div className="qa-header-info">
              <div className="qa-header-title">ADD TASK</div>
              <div className="qa-header-subtitle">{monthName} {year}</div>
            </div>
            <div className="qa-header-modes">
              {[["quick", "⚡ Quick"], ["list", "📋 List"]].map(([m, label]) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`qa-header-mode-btn${mode === m ? " active" : ""}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button onClick={onClose} className="qa-header-close">✕</button>
          </div>

          {/* Day selector */}
          <div style={{ marginBottom: 16 }}>
            <div className="d-flex align-center" style={{ gap: 8, marginBottom: 8 }}>
              <span className="qa-section-title" style={{ marginBottom: 0 }}>Day</span>
              <span className="qa-badge">{selectedDate}</span>
            </div>
            <div className="qa-days-row">
              {allDays.map(d => {
                const isToday = year === now.getFullYear() && month === now.getMonth() && d === now.getDate();
                const isSel   = d === day;
                const dow     = new Date(year, month, d).toLocaleDateString("en", { weekday: "short" });
                return (
                  <div
                    key={d}
                    onClick={() => setDay(d)}
                    className={`qa-day-item${isSel ? " active" : isToday ? " today" : ""}`}
                  >
                    <span className="qa-day-item-dow" style={{ color: isSel ? C.gold : C.gray }}>{dow.toUpperCase()}</span>
                    <span className="qa-day-item-dom" style={{ color: isSel ? C.gold : isToday ? C.neon : C.off }}>{d}</span>
                    {isToday && !isSel && <div className="qa-day-item-dot" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick / List mode content */}
          {mode === "quick" ? (
            <>
              <div style={{ marginBottom: 14 }}>
                <div className="qa-section-title">Task</div>
                <div style={{ position: "relative" }}>
                  <input
                    ref={inputRef}
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleAdd()}
                    placeholder="Type your task… press Enter or click Add"
                    className="qa-input"
                    style={{ borderColor: text ? C.purp2 : C.border }}
                    onFocus={e => e.target.style.borderColor = C.neon}
                    onBlur={e => e.target.style.borderColor = text ? C.purp2 : C.border}
                  />
                  {added > 0 && <div className="qa-added-toast">✓ Added!</div>}
                </div>
              </div>
              {renderOptions(pri, setPri, cat, setCat, time, setTime, false)}
              <button
                onClick={handleAdd}
                disabled={!text.trim()}
                style={{
                  width: "100%", padding: "13px", borderRadius: 12, fontSize: 13, fontWeight: 700,
                  cursor: text.trim() ? "pointer" : "default", fontFamily: "inherit", transition: "all .15s",
                  background: text.trim() ? `linear-gradient(135deg,${C.purple},${C.purp2})` : C.lgray,
                  color: C.white, border: "none", boxShadow: text.trim() ? `0 4px 20px ${C.purple}66` : "none"
                }}
              >
                ✚ Add Task to {selectedDate}
              </button>
            </>
          ) : (
            <>
              <div style={{ background: C.panel, borderRadius: 10, padding: "12px 14px", marginBottom: 12,
                border: `1px solid ${C.border}`, fontSize: 11, color: C.gray, lineHeight: 1.7 }}>
                <span style={{ color: C.neon, fontWeight: 700 }}>📋 List Mode</span> — type one task per line.
                All tasks will be added to <span style={{ color: C.gold }}>{selectedDate}</span> with the same priority, category and time below.
              </div>
              <div style={{ marginBottom: 12 }}>
                <div className="d-flex align-center" style={{ gap: 8, marginBottom: 6 }}>
                  <span className="qa-section-title" style={{ marginBottom: 0 }}>Tasks</span>
                  {bulkLines > 0 && <span className="qa-badge">{bulkLines} task{bulkLines !== 1 ? "s" : ""}</span>}
                </div>
                <div style={{ position: "relative" }}>
                  <textarea
                    ref={bulkRef}
                    value={bulk}
                    onChange={e => setBulk(e.target.value)}
                    placeholder={"Morning workout\nReply to emails\nReview project proposal\nCall the dentist\n…"}
                    rows={7}
                    className="qa-input"
                    style={{ borderColor: bulk.trim() ? C.purp2 : C.border, resize: "vertical", height: "auto", minHeight: 120 }}
                    onFocus={e => e.target.style.borderColor = C.neon}
                    onBlur={e => e.target.style.borderColor = bulk.trim() ? C.purp2 : C.border}
                  />
                  {added > 0 && <div className="qa-added-bulk-toast">✓ {added} added!</div>}
                </div>
              </div>
              {renderOptions(pri, setPri, cat, setCat, time, setTime, true)}
              <button
                onClick={handleBulkAdd}
                disabled={!bulk.trim()}
                style={{
                  width: "100%", padding: "13px", borderRadius: 12, fontSize: 13, fontWeight: 700,
                  cursor: bulk.trim() ? "pointer" : "default", fontFamily: "inherit", transition: "all .15s",
                  background: bulk.trim() ? `linear-gradient(135deg,${C.purple},${C.purp2})` : C.lgray,
                  color: C.white, border: "none", boxShadow: bulk.trim() ? `0 4px 20px ${C.purple}66` : "none"
                }}
              >
                ✚ Add {bulkLines > 0 ? bulkLines + " Task" + (bulkLines !== 1 ? "s" : "") : "Tasks"} to {selectedDate}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* Shared options grid */
function renderOptions(pri, setPri, cat, setCat, time, setTime, compact) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: compact ? 8 : 10, marginBottom: compact ? 14 : 18 }}>
      <div className={`qa-options-box${compact ? " compact" : ""}`}>
        <div className="qa-options-title priority">Priority</div>
        <div className={`qa-options-list${compact ? " compact" : ""}`}>
          {TASK_PRIS.map(p => (
            <div
              key={p.label}
              onClick={() => setPri(p.label)}
              className={`qa-option-item${compact ? " compact" : ""}${pri === p.label ? " active" : ""}`}
            >
              <div
                className="qa-option-dot"
                style={{ background: p.col, color: p.col }}
              />
              <span className={`qa-option-label${pri === p.label ? " active" : ""}`}>
                {p.label.split(" ").slice(1).join(" ")}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className={`qa-options-box${compact ? " compact" : ""}`}>
        <div className="qa-options-title category">Category</div>
        <div className={`qa-options-list${compact ? " compact" : ""}`}>
          {TASK_CATS.map(c => (
            <div
              key={c}
              onClick={() => setCat(c)}
              className={`qa-option-item-text${compact ? " compact" : ""}${cat === c ? " active" : ""}`}
            >
              {c}
            </div>
          ))}
        </div>
      </div>
      <div className={`qa-options-box${compact ? " compact" : ""}`}>
        <div className="qa-options-title time">
          {compact ? "Time" : "Time Est."}
        </div>
        <div className={`qa-options-list${compact ? " compact" : ""}`}>
          {["15 min", "30 min", "45 min", "60 min", "90 min", "2 hrs", "3+ hrs", "All day"].map(t => (
            <div
              key={t}
              onClick={() => setTime(t)}
              className={`qa-option-item-text${compact ? " compact" : ""}${time === t ? " active" : ""}`}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
