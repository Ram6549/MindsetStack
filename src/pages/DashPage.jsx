import { useMemo } from "react";
import { C, TASK_STATS } from "../constants";
import { habitName, habitAvoid } from "../utils";

export default function DashPage({ habits, completions, tasks, year, month, days }) {
  const now = new Date();
  const mk = `${year}-${String(month).padStart(2, "0")}`;
  const monthTasks = tasks[mk] || [];

  const stats = useMemo(() => {
    let totalDone = 0, totalPoss = 0;
    const perHabit = habits.map((h, hi) => {
      let done = 0;
      for (let d = 1; d <= days; d++) {
        const v = completions[mk]?.[hi]?.[d];
        const avoid = habitAvoid(h);
        if (avoid) { if (v !== "done") done++; }
        else { if (v === "done") done++; }
      }
      const pastDays = year === now.getFullYear() && month === now.getMonth() ? Math.min(now.getDate(), days) : days;
      totalDone += done; totalPoss += pastDays;
      return { name: habitName(h), done, total: pastDays, pct: pastDays > 0 ? Math.round(done / pastDays * 100) : 0, avoid: habitAvoid(h) };
    });

    const tTotal = monthTasks.filter(t => t.task?.trim()).length;
    const tDone = monthTasks.filter(t => t.status === "✅ Done").length;
    const tPct = tTotal > 0 ? Math.round(tDone / tTotal * 100) : 0;

    const overallPct = totalPoss > 0 ? Math.round(totalDone / totalPoss * 100) : 0;
    const tsByStatus = TASK_STATS.map(s => ({ ...s, count: monthTasks.filter(t => t.status === s.label && t.task?.trim()).length }));

    // Weekly breakdown
    const weeks = [];
    for (let w = 0; w < Math.ceil(days / 7); w++) {
      const ws = w * 7 + 1, we = Math.min(ws + 6, days);
      let wd = 0, wp = 0;
      for (let d = ws; d <= we; d++) {
        habits.forEach((h, hi) => {
          const v = completions[mk]?.[hi]?.[d];
          const avoid = habitAvoid(h);
          if (avoid) { if (v !== "done") wd++; } else { if (v === "done") wd++; }
          wp++;
        });
      }
      weeks.push({ label: `W${w + 1}`, start: ws, end: we, done: wd, total: wp, pct: wp > 0 ? Math.round(wd / wp * 100) : 0 });
    }

    return { perHabit, tTotal, tDone, tPct, overallPct, tsByStatus, weeks };
  }, [habits, completions, tasks, year, month, days, mk]);

  const pCol = (p) => p >= 80 ? C.lime : p >= 50 ? C.gold : p >= 30 ? C.orange : C.red;

  return (
    <div>
      <div className="page-title" style={{ marginBottom: 6 }}>DASHBOARD</div>
      <div className="page-subtitle" style={{ marginBottom: 24 }}>Monthly overview · Habit scores · Task completion</div>

      {/* Top cards */}
      <div className="dashboard-grid-4" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "OVERALL SCORE", value: `${stats.overallPct}%`, color: pCol(stats.overallPct), icon: "📊" },
          { label: "HABITS TRACKED", value: habits.length, color: C.neon, icon: "💪" },
          { label: "TASKS DONE", value: `${stats.tDone}/${stats.tTotal}`, color: pCol(stats.tPct), icon: "✅" },
          { label: "TASK COMPLETION", value: `${stats.tPct}%`, color: pCol(stats.tPct), icon: "🎯" },
        ].map(card => (
          <div key={card.label} className="card" style={{ padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: card.color + "22", border: `1px solid ${card.color}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{card.icon}</div>
            <div>
              <div style={{ fontSize: 9, color: C.gray, fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase" }}>{card.label}</div>
              <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 28, color: card.color, letterSpacing: 1, lineHeight: 1.1 }}>{card.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Habit breakdown */}
      <div className="card" style={{ padding: "20px 24px", marginBottom: 20 }}>
        <div className="card-header" style={{ marginBottom: 16 }}>HABIT BREAKDOWN</div>
        {stats.perHabit.length === 0 && <div style={{ color: C.gray, fontSize: 12, padding: "20px 0", textAlign: "center" }}>No habits to display</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[...stats.perHabit].sort((a, b) => b.pct - a.pct).map((h, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 180, fontSize: 11, color: h.avoid ? C.orange : C.off, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flexShrink: 0 }}>
                {h.avoid && <span style={{ fontSize: 8, color: C.red, marginRight: 4 }}>🚫</span>}{h.name}
              </div>
              <div style={{ flex: 1, height: 10, background: C.panel, borderRadius: 6, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${h.pct}%`, borderRadius: 6, transition: "width .4s", background: h.pct >= 80 ? `linear-gradient(90deg,${C.green},${C.lime})` : h.pct >= 50 ? `linear-gradient(90deg,${C.purple},${C.neon})` : C.purp2 }} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: pCol(h.pct), minWidth: 36, textAlign: "right" }}>{h.pct}%</span>
              <span style={{ fontSize: 9, color: C.gray, minWidth: 50, textAlign: "right" }}>{h.done}/{h.total}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly grid + Task status */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div className="card" style={{ padding: "20px 24px" }}>
          <div className="card-header" style={{ marginBottom: 14 }}>WEEKLY BREAKDOWN</div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${stats.weeks.length},1fr)`, gap: 8, textAlign: "center" }}>
            {stats.weeks.map(w => (
              <div key={w.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 10, color: C.gray, fontWeight: 600 }}>{w.label}</span>
                <div style={{ width: "100%", minHeight: 60, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                  <div style={{ height: `${Math.max(4, w.pct * 0.6)}px`, background: `linear-gradient(180deg,${pCol(w.pct)},${pCol(w.pct)}88)`, borderRadius: "4px 4px 0 0", transition: "height .4s" }} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: pCol(w.pct) }}>{w.pct}%</span>
                <span style={{ fontSize: 8, color: C.lgray }}>Days {w.start}–{w.end}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card" style={{ padding: "20px 24px" }}>
          <div className="card-header" style={{ marginBottom: 14 }}>TASK STATUS</div>
          {stats.tsByStatus.map(s => (
            <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 10, color: s.fg, minWidth: 120 }}>{s.label}</span>
              <div style={{ flex: 1, height: 8, background: C.panel, borderRadius: 4, overflow: "hidden" }}>
                <div style={{ height: "100%", width: stats.tTotal > 0 ? `${Math.round(s.count / stats.tTotal * 100)}%` : "0%", background: s.fg, borderRadius: 4, transition: "width .4s" }} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: s.fg, minWidth: 24, textAlign: "right" }}>{s.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
