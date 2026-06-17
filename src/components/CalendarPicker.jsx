import { memo, useState, useMemo } from "react";
import { C, MONTHS } from "../constants";
import { dim, ordinal } from "../utils";

function CalendarPicker({ allDays, onSelect, initYear, initMonth }) {
  const now = new Date();
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [view,     setView]     = useState("days");
  const [calYear,  setCalYear]  = useState(initYear);
  const [calMonth, setCalMonth] = useState(initMonth);
  const [yrPage,   setYrPage]   = useState(Math.floor(initYear / 16) * 16);

  /* build a lookup: "y-m-d" → rich day object */
  const dayMap = useMemo(() => {
    const map = {};
    allDays.forEach(x => { map[`${x.y}-${x.m}-${x.d}`] = x; });
    return map;
  }, [allDays]);

  const taskDaysCountMap = useMemo(() => {
    const map = {};
    allDays.forEach(x => {
      if (x.dtasks && x.dtasks.length > 0) {
        const key = `${x.y}-${x.m}`;
        map[key] = (map[key] || 0) + 1;
      }
    });
    return map;
  }, [allDays]);

  const makeDay = (y, m, d) => {
    const key = `${y}-${m}-${d}`;
    if (dayMap[key]) return dayMap[key];
    const date   = new Date(y, m, d);
    return {
      y, m, d, date,
      dow:   date.toLocaleDateString("en", { weekday: "long" }),
      dowS:  date.toLocaleDateString("en", { weekday: "short" }),
      isToday:    now.getFullYear() === y && now.getMonth() === m && now.getDate() === d,
      isFuture:   date > now,
      isPast:     date < today0,
      isThisWeek: false,
      dtasks: [], doneC: 0, pct: null,
      monthLabel: `${MONTHS[m].slice(0, 3)} ${y}`,
      ord: ordinal(d),
    };
  };

  /* ── YEARS VIEW ── */
  if (view === "years") {
    const years = Array.from({ length: 16 }, (_, i) => yrPage + i);
    return (
      <div className="cal-picker-padding">
        <div className="cal-picker-header">
          <button className="btn-nav" onClick={() => setYrPage(p => p - 16)} aria-label="Previous years">‹</button>
          <span className="cal-picker-header-title" style={{ color: C.gold }}>
            {yrPage} – {yrPage + 15}
          </span>
          <button className="btn-nav" onClick={() => setYrPage(p => p + 16)} aria-label="Next years">›</button>
        </div>
        <div className="cal-picker-grid-4">
          {years.map(y => {
            const isNow = y === now.getFullYear(), isSel = y === calYear;
            return (
              <button
                key={y}
                onClick={() => { setCalYear(y); setView("months"); }}
                className={`cal-picker-year-btn${isSel ? " active" : isNow ? " today" : ""}`}
                style={{
                  fontWeight: isSel ? 700 : 400,
                  border: `1px solid ${isSel ? C.purp2 : isNow ? C.neon + "55" : C.border}`,
                  background: isSel ? C.purple : isNow ? "rgba(168,85,247,.12)" : "transparent",
                  color: isSel ? C.white : isNow ? C.neon : C.off,
                  boxShadow: isSel ? `0 0 14px ${C.purple}66` : "none"
                }}
              >
                {y}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /* ── MONTHS VIEW ── */
  if (view === "months") {
    return (
      <div className="cal-picker-padding">
        <div className="cal-picker-header">
          <button className="btn-nav" onClick={() => setCalYear(y => y - 1)} aria-label="Previous year">‹</button>
          <button className="cal-picker-hdr-btn" onClick={() => setView("years")}>
            {calYear}
          </button>
          <button className="btn-nav" onClick={() => setCalYear(y => y + 1)} aria-label="Next year">›</button>
        </div>
        <div className="cal-picker-grid-4">
          {MONTHS.map((name, mi) => {
            const isNow = mi === now.getMonth() && calYear === now.getFullYear();
            const isSel = mi === calMonth;
            const taskDaysCount = taskDaysCountMap[`${calYear}-${mi}`] || 0;
            return (
              <button
                key={mi}
                onClick={() => { setCalMonth(mi); setView("days"); }}
                className={`cal-picker-month-btn${isSel ? " active" : isNow ? " today" : ""}`}
                style={{
                  fontWeight: isSel ? 700 : 400,
                  border: `1px solid ${isSel ? C.purp2 : isNow ? C.neon + "55" : C.border}`,
                  background: isSel ? C.purple : isNow ? "rgba(168,85,247,.12)" : "transparent",
                  color: isSel ? C.white : isNow ? C.neon : C.off,
                  boxShadow: isSel ? `0 0 14px ${C.purple}66` : "none"
                }}
              >
                <span>{name.slice(0, 3).toUpperCase()}</span>
                {taskDaysCount > 0 && (
                  <span className="cal-picker-month-badge" style={{ color: isSel ? C.gold : C.neon }}>
                    {taskDaysCount}d
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /* ── DAYS VIEW ── */
  const dInMonth = dim(calYear, calMonth);
  const firstDOW = new Date(calYear, calMonth, 1).getDay();
  const offset   = (firstDOW + 6) % 7; // Monday = 0
  const cells    = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= dInMonth; d++) cells.push(makeDay(calYear, calMonth, d));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const prevM = () => { if (calMonth === 0) { setCalYear(y => y - 1); setCalMonth(11); } else setCalMonth(m => m - 1); };
  const nextM = () => { if (calMonth === 11) { setCalYear(y => y + 1); setCalMonth(0); } else setCalMonth(m => m + 1); };
  const DOW_H = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

  return (
    <div className="cal-picker-days-padding">
      <div className="cal-picker-header-days">
        <button className="btn-nav d-flex align-center justify-center" style={{ fontSize: 16, padding: "4px 12px" }} onClick={prevM} aria-label="Previous month">‹</button>
        <div className="d-flex align-center" style={{ gap: 2 }}>
          <button className="cal-picker-hdr-btn active" onClick={() => setView("months")}>
            {MONTHS[calMonth].toUpperCase()}
          </button>
          <button className="cal-picker-hdr-btn" onClick={() => setView("years")}>
            {calYear}
          </button>
        </div>
        <button className="btn-nav d-flex align-center justify-center" style={{ fontSize: 16, padding: "4px 12px" }} onClick={nextM} aria-label="Next month">›</button>
      </div>

      <div className="cal-picker-grid-7" style={{ marginBottom: 4 }}>
        {DOW_H.map((h, i) => (
          <div
            key={h}
            className={`cal-picker-dow-header${i >= 5 ? " weekend" : ""}`}
          >
            {h}
          </div>
        ))}
      </div>

      {weeks.map((wk, wi) => (
        <div key={wi} className="cal-picker-grid-7" style={{ marginBottom: 2 }}>
          {wk.map((item, di) => {
            if (!item) return <div key={di} />;
            const { d, isToday, isPast, dtasks, pct } = item;
            const hasTasks = dtasks.length > 0;
            const pCol = pct === 100 ? C.lime : pct >= 50 ? C.gold : pct > 0 ? C.orange : null;
            const isWE = di >= 5;
            return (
              <button
                key={di}
                onClick={() => onSelect(item)}
                aria-label={`${MONTHS[calMonth]} ${d}${hasTasks ? `, ${dtasks.length} tasks` : ""}`}
                className={`cal-picker-day-btn${isToday ? " today" : hasTasks ? " has-tasks" : ""}${isPast && !hasTasks ? " past-empty" : ""}`}
                style={{
                  border: `1px solid ${isToday ? C.neon : hasTasks ? "rgba(168,85,247,.35)" : C.border}`,
                  background: isToday ? C.purple : hasTasks ? C.card : "transparent",
                  boxShadow: isToday ? `0 0 10px ${C.neon}55` : "none",
                }}
              >
                <span
                  className="cal-picker-day-num"
                  style={{
                    fontWeight: isToday ? 800 : hasTasks ? 600 : 400,
                    color: isToday ? C.white : isWE ? C.neon + "99" : hasTasks ? C.off : isPast ? C.lgray : C.gray
                  }}
                >
                  {d}
                </span>
                {hasTasks ? (
                  <div className="cal-picker-day-dot" style={{ background: pCol || C.lgray }} />
                ) : (
                  <div className="cal-picker-day-dot-empty" />
                )}
              </button>
            );
          })}
        </div>
      ))}

      <div className="cal-picker-legend">
        {[[C.lime, "Complete"], [C.gold, "Half done"], [C.orange, "Started"], [C.lgray, "Pending"]].map(([col, lbl]) => (
          <div key={lbl} className="cal-picker-legend-item">
            <div className="cal-picker-legend-dot" style={{ background: col }} />
            <span className="cal-picker-legend-label">{lbl}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(CalendarPicker);
