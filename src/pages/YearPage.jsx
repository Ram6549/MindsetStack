import { useState, useMemo } from "react";
import { C, MONTHS } from "../constants";
import { dim, mkey, habitSucceeded, elapsedDays } from "../utils";

export default function YearPage({ habits, completions, year: initYear }) {
  const [year, setYear] = useState(initYear);
  const today = new Date().toDateString();
  const now = useMemo(() => new Date(today), [today]);

  const yearStats = useMemo(() => {
    const months = [];
    for (let m = 0; m < 12; m++) {
      const d2 = dim(year, m), mk2 = mkey(year, m);
      const pastDays = elapsedDays(year, m, now);
      let done = 0, total = 0;
      const dayData = [];
      for (let d = 1; d <= d2; d++) {
        let dd = 0, dt = 0;
        if (d <= pastDays) habits.forEach((h, hi) => {
          const v = completions[mk2]?.[hi]?.[d];
          if (habitSucceeded(h, v)) dd++;
          dt++;
        });
        done += dd; total += dt;
        dayData.push({ d, done: dd, total: dt, pct: dt > 0 ? Math.round(dd / dt * 100) : 0 });
      }
      months.push({ m, name: MONTHS[m], days: d2, done, total, pct: total > 0 ? Math.round(done / total * 100) : 0, dayData });
    }
    return months;
  }, [habits, completions, year, now]);

  const pCol = (p) => p >= 80 ? C.lime : p >= 50 ? C.gold : p >= 30 ? C.orange : C.red;
  const heatCol = (p) => {
    if (p === 0) return C.panel;
    if (p >= 90) return C.lime;
    if (p >= 70) return C.green;
    if (p >= 50) return C.gold;
    if (p >= 30) return C.orange;
    return C.red;
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24 }}>
        <div className="page-title">YEAR VIEW</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
          <button onClick={() => setYear(y => y - 1)} className="btn-nav" aria-label="Previous year">‹</button>
          <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 32, color: C.gold, letterSpacing: 3, minWidth: 80, textAlign: "center" }}>{year}</span>
          <button onClick={() => setYear(y => y + 1)} className="btn-nav" aria-label="Next year">›</button>
          {year !== now.getFullYear() && (
            <button onClick={() => setYear(now.getFullYear())} className="btn-primary" style={{ padding: "6px 14px", fontSize: 11 }}>THIS YEAR</button>
          )}
        </div>
      </div>

      {/* Month cards */}
      <div className="year-grid-4" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 28 }}>
        {yearStats.map(ms => {
          const isCurMonth = year === now.getFullYear() && ms.m === now.getMonth();
          return (
            <div key={ms.m} className="card" style={{
              padding: "16px 18px", position: "relative", overflow: "hidden",
              border: isCurMonth ? `1px solid ${C.purp2}` : undefined,
              boxShadow: isCurMonth ? `0 0 16px ${C.purple}44` : undefined,
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 16, color: isCurMonth ? C.gold : C.white, letterSpacing: 1.5 }}>{ms.name.toUpperCase()}</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: pCol(ms.pct) }}>{ms.pct}%</span>
              </div>
              <div style={{ height: 6, background: C.panel, borderRadius: 4, overflow: "hidden", marginBottom: 10 }}>
                <div style={{ height: "100%", width: `${ms.pct}%`, background: `linear-gradient(90deg,${pCol(ms.pct)},${pCol(ms.pct)}88)`, borderRadius: 4, transition: "width .4s" }} />
              </div>
              <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                {ms.dayData.map(dd => {
                  const isToday = year === now.getFullYear() && ms.m === now.getMonth() && dd.d === now.getDate();
                  return (
                    <div key={dd.d} title={`${ms.name} ${dd.d}: ${dd.pct}% (${dd.done}/${dd.total})`}
                      style={{
                        width: 12, height: 12, borderRadius: 3,
                        background: dd.total > 0 ? heatCol(dd.pct) : C.panel,
                        border: isToday ? `1.5px solid ${C.neon}` : `1px solid ${C.border}`,
                        opacity: dd.total > 0 ? 1 : 0.3,
                      }} />
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 8, marginTop: 8, fontSize: 9, color: C.gray }}>
                <span>{ms.done}/{ms.total}</span>
                <span>·</span>
                <span>{ms.days} days</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Heatmap legend */}
      <div className="card" style={{ padding: "16px 24px" }}>
        <div className="card-header" style={{ marginBottom: 12 }}>CONTRIBUTION HEATMAP LEGEND</div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
          {[[C.panel, "0%"], [C.red, "1–29%"], [C.orange, "30–49%"], [C.gold, "50–69%"], [C.green, "70–89%"], [C.lime, "90–100%"]].map(([col, lbl]) => (
            <div key={lbl} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <div style={{ width: 14, height: 14, borderRadius: 3, background: col, border: `1px solid ${C.border}` }} />
              <span style={{ fontSize: 10, color: C.gray }}>{lbl}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
