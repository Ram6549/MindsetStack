import { useState, useMemo } from "react";
import { C, MONTHS } from "../constants";
import { dim, mkey, habitSucceeded, elapsedDays } from "../utils";
import { load, save, profKey } from "../storage";

export default function ReviewPage({ habits, completions, tasks, year, month, activeId }) {
  // Independent month navigation
  const [viewYear,  setViewYear]  = useState(year);
  const [viewMonth, setViewMonth] = useState(month);
  const [selWeek,   setSelWeek]   = useState(0);

  const now = new Date();
  const reviewKey = profKey(activeId, "reviews");

  // Reviews are kept in React state so controlled textareas re-render on change
  const [localReviews, setLocalReviews] = useState(() => load(reviewKey) || {});
  const [saveError, setSaveError] = useState("");

  // App remounts this page when switching or resetting profiles.

  const goToPrev = () => {
    if (viewMonth === 0) { setViewYear(y => y - 1); setViewMonth(11); }
    else                 { setViewMonth(m => m - 1); }
    setSelWeek(0);
  };
  const goToNext = () => {
    if (viewMonth === 11) { setViewYear(y => y + 1); setViewMonth(0); }
    else                  { setViewMonth(m => m + 1); }
    setSelWeek(0);
  };
  const goToToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelWeek(0);
  };

  const isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth();
  const pastDays = elapsedDays(viewYear, viewMonth);

  // Build weeks for the viewed month
  const weeks = useMemo(() => {
    const d2  = dim(viewYear, viewMonth);
    const mk2 = mkey(viewYear, viewMonth);
    const result = [];
    for (let w = 0; w < Math.ceil(d2 / 7); w++) {
      const ws = w * 7 + 1, we = Math.min(ws + 6, d2);
      let hDone = 0, hTotal = 0;
      for (let d = ws; d <= Math.min(we, pastDays); d++) {
        habits.forEach((h, hi) => {
          const v = completions[mk2]?.[hi]?.[d];
          if (habitSucceeded(h, v)) hDone++;
          hTotal++;
        });
      }
      const monthTasks = tasks[mk2] || [];
      const wTasks = monthTasks.filter(t => t.num >= ws && t.num <= we && t.task?.trim());
      const tDone  = wTasks.filter(t => t.status === "✅ Done").length;
      result.push({
        label: `Week ${w + 1}`, start: ws, end: we,
        hPct:   hTotal > 0        ? Math.round(hDone / hTotal * 100)  : 0,
        tCount: wTasks.length, tDone,
        tPct:   wTasks.length > 0 ? Math.round(tDone / wTasks.length * 100) : 0,
      });
    }
    return result;
  }, [habits, completions, tasks, viewYear, viewMonth, pastDays]);

  const wk = weeks[selWeek] || weeks[0];

  // Derive current review from state (not directly from localStorage)
  const mk          = mkey(viewYear, viewMonth);
  const weekReviews = localReviews[mk]         || {};
  const curReview   = weekReviews[selWeek]     || {};

  // Persist before committing the edit; failed writes keep the previous saved value.
  const saveField = (field, value) => {
    const next = { ...localReviews, [mk]: { ...localReviews[mk], [selWeek]: { ...curReview, [field]: value } } };
    try { save(reviewKey, next); setLocalReviews(next); setSaveError(""); }
    catch (error) { setSaveError(error.message); }
  };

  const pCol = (p) => p >= 80 ? C.lime : p >= 50 ? C.gold : p >= 30 ? C.orange : C.red;

  return (
    <div>
      {saveError && <div role="alert" style={{ color: C.red }}>{saveError} This edit was not accepted.</div>}
      {/* ── Header row ─────────────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginBottom: 6, flexWrap: "wrap" }}>
        <div>
          <div className="page-title">WEEKLY REVIEW</div>
          <div className="page-subtitle">Reflect on your progress · Write highlights and areas of improvement</div>
        </div>

        {/* Month navigator */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
          <button onClick={goToPrev} className="btn-nav" aria-label="Previous month">‹</button>
          <div style={{
            fontFamily: "'Bebas Neue',sans-serif", fontSize: 22,
            color: isCurrentMonth ? C.gold : C.white,
            letterSpacing: 2, minWidth: 190, textAlign: "center", lineHeight: 1,
          }}>
            {MONTHS[viewMonth]} {viewYear}
          </div>
          <button onClick={goToNext} className="btn-nav" aria-label="Next month">›</button>
          {!isCurrentMonth && (
            <button onClick={goToToday} className="btn-primary" style={{ padding: "6px 14px", fontSize: 11 }}>
              THIS MONTH
            </button>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 24 }} />

      {/* ── Week selector tabs ──────────────────────────────────────── */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {weeks.map((w, i) => {
          const a = i === selWeek;
          return (
            <button key={i} onClick={() => setSelWeek(i)}
              className="review-week-btn"
              style={{
                background:  a ? C.purple : C.card,
                border:      `1px solid ${a ? C.purp2 : C.border}`,
                color:       a ? C.gold : C.off,
                fontWeight:  a ? 700 : 400,
                boxShadow:   a ? `0 0 14px ${C.purple}66` : "none",
              }}>
              <span className="review-week-label">{w.label}</span>
              <span className="review-week-days" style={{ color: a ? C.neon : C.gray }}>Days {w.start}–{w.end}</span>
              <div className="review-week-stats">
                <span className="review-week-stat-val" style={{ color: pCol(w.hPct) }}>H: {w.hPct}%</span>
                <span className="review-week-stat-val" style={{ color: pCol(w.tPct) }}>T: {w.tPct}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {wk && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {/* ── Stats row ─────────────────────────────────────────── */}
          <div className="review-stats-row">
            {[
              { label: "HABIT SCORE",     value: `${wk.hPct}%`,            color: pCol(wk.hPct), icon: "💪" },
              { label: "TASK COMPLETION", value: `${wk.tPct}%`,            color: pCol(wk.tPct), icon: "✅" },
              { label: "TASKS",           value: `${wk.tDone}/${wk.tCount}`, color: C.neon,      icon: "📋" },
            ].map(card => (
              <div key={card.label} className="card" style={{ padding: "16px 20px", display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 12,
                  background: card.color + "22", border: `1px solid ${card.color}44`,
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18,
                }}>{card.icon}</div>
                <div>
                  <div style={{ fontSize: 8, color: C.gray, fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase" }}>{card.label}</div>
                  <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 24, color: card.color, lineHeight: 1.1 }}>{card.value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* ── Journal sections ───────────────────────────────────── */}
          <div className="review-grid-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            {[
              { field: "wins",      label: "🏆 WINS & HIGHLIGHTS", desc: "What went well this week?",               color: C.lime },
              { field: "struggles", label: "💥 STRUGGLES",          desc: "What was hard? What got in the way?",     color: C.red  },
              { field: "lessons",   label: "💡 LESSONS LEARNED",    desc: "What will you do differently next week?", color: C.gold },
              { field: "gratitude", label: "🙏 GRATITUDE",          desc: "What are you grateful for?",              color: C.neon },
            ].map(sec => (
              <div key={sec.field} className="card" style={{ padding: "18px 22px" }}>
                <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 15, color: sec.color, letterSpacing: 1.5, marginBottom: 4 }}>{sec.label}</div>
                <div style={{ fontSize: 10, color: C.gray, marginBottom: 10 }}>{sec.desc}</div>
                <textarea className="task-notes-area" rows={4}
                  value={curReview[sec.field] || ""}
                  onChange={e => saveField(sec.field, e.target.value)}
                  placeholder={`Write your ${sec.field}…`}
                  onFocus={e => e.target.style.borderColor = sec.color}
                  onBlur={e => e.target.style.borderColor = C.border} />
              </div>
            ))}
          </div>

          {/* ── Goals ─────────────────────────────────────────────── */}
          <div className="card" style={{ padding: "18px 22px" }}>
            <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 15, color: C.gold, letterSpacing: 1.5, marginBottom: 4 }}>🎯 NEXT WEEK GOALS</div>
            <div style={{ fontSize: 10, color: C.gray, marginBottom: 10 }}>What 3 things are most important for next week?</div>
            <textarea className="task-notes-area" rows={3}
              value={curReview.goals || ""}
              onChange={e => saveField("goals", e.target.value)}
              placeholder={"1. …\n2. …\n3. …"}
              onFocus={e => e.target.style.borderColor = C.gold}
              onBlur={e => e.target.style.borderColor = C.border} />
          </div>
        </div>
      )}
    </div>
  );
}
