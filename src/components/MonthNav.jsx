import { memo } from "react";
import { C, MONTHS } from "../constants";

function MonthNav({ year, month, setYear, setMonth }) {
  const now   = new Date();
  const isNow = year === now.getFullYear() && month === now.getMonth();

  const prev = () =>
    month === 0 ? (setMonth(11), setYear(y => y - 1)) : setMonth(m => m - 1);
  const next = () =>
    month === 11 ? (setMonth(0), setYear(y => y + 1)) : setMonth(m => m + 1);

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10,
      background: C.card, borderRadius: 12,
      padding: "10px 18px", border: `1px solid ${C.border}`,
      userSelect: "none", width: "100%", boxSizing: "border-box"
    }}>
      <button onClick={prev} className="btn-nav" aria-label="Previous month">‹</button>
      <span style={{
        fontFamily: "'Bebas Neue',sans-serif", fontSize: 26, color: C.gold,
        letterSpacing: 2, minWidth: 210, textAlign: "center"
      }}>
        {MONTHS[month].toUpperCase()} {year}
      </span>
      <button onClick={next} className="btn-nav" aria-label="Next month">›</button>
      {!isNow && (
        <button
          onClick={() => { setYear(now.getFullYear()); setMonth(now.getMonth()); }}
          className="btn-primary"
          style={{ padding: "5px 12px", fontSize: 11, letterSpacing: 1 }}
          aria-label="Go to today"
        >
          TODAY
        </button>
      )}
    </div>
  );
}

export default memo(MonthNav);
