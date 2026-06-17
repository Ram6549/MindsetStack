import { memo } from "react";
import { C, TASK_PRIS, TASK_STATS } from "../constants";

function DayRow({ item, idx, cursor, query, onGo, onRowEnter, onRowMove, onRowLeave }) {
  const { d, dow, dowS, isToday, isFuture, ord, dtasks, doneC, pct, monthLabel } = item;
  const isCur  = idx === cursor;
  const pCol   = pct === 100 ? C.lime : pct >= 50 ? C.gold : pct > 0 ? C.orange : C.lgray;
  const q      = query?.trim().toLowerCase() || "";

  const hl = (text) => {
    if (!q) return text;
    const i = text.toLowerCase().indexOf(q);
    if (i === -1) return text;
    return <>{text.slice(0, i)}<mark style={{ background: C.neon + "44", color: C.neon, borderRadius: 2, padding: "0 1px" }}>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
  };

  const matchTasks = q && !dow.toLowerCase().startsWith(q) && !/^\d+$/.test(q)
    ? dtasks.filter(t => t.task.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)) : [];

  return (
    <div data-item
      role="option"
      aria-selected={isCur}
      onMouseDown={() => onGo(item)}
      onMouseEnter={() => onRowEnter(item)}
      onMouseMove={onRowMove}
      onMouseLeave={onRowLeave}
      style={{
        padding: "10px 20px", cursor: "pointer", display: "flex", alignItems: "center", gap: 14,
        background: isCur ? "#1E1E38" : "transparent",
        borderBottom: `1px solid ${C.border}`,
        borderLeft: `3px solid ${isCur ? C.neon : isToday ? C.gold : "transparent"}`,
        transition: "background .08s",
      }}
    >
      <div style={{
        width: 52, height: 52, borderRadius: 12, flexShrink: 0,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        background: isToday ? C.purple : isCur ? "#2D1B4E" : C.deep,
        border: `1px solid ${isToday ? C.neon : isCur ? C.purp2 : C.border}`,
      }}>
        <span style={{ fontSize: 8, color: isToday ? C.neon : C.gray, fontWeight: 700, letterSpacing: .5 }}>{dowS.toUpperCase()}</span>
        <span style={{ fontSize: 21, fontWeight: 800, color: isToday ? C.white : C.off, lineHeight: 1.1 }}>{d}</span>
        {isToday
          ? <span style={{ fontSize: 6, color: C.neon, fontWeight: 800, letterSpacing: .5 }}>TODAY</span>
          : <span style={{ fontSize: 7, color: C.lgray }}>{monthLabel}</span>}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 3, flexWrap: "wrap" }}>
          <span style={{ fontSize: 14, fontWeight: 600, color: C.off }}>{hl(dow)}, {hl(ord)}</span>
          {isToday && <span style={{ fontSize: 9, background: C.neon + "22", color: C.neon, border: `1px solid ${C.neon}44`, borderRadius: 4, padding: "1px 6px", fontWeight: 700 }}>TODAY</span>}
          {isFuture && dtasks.length > 0 && pct < 100 && <span style={{ fontSize: 9, background: C.orange + "22", color: C.orange, border: `1px solid ${C.orange}44`, borderRadius: 4, padding: "1px 6px", fontWeight: 600 }}>UPCOMING</span>}
          {!isFuture && !isToday && dtasks.length > 0 && pct !== 100 && <span style={{ fontSize: 9, background: C.red + "22", color: C.red, border: `1px solid ${C.red}44`, borderRadius: 4, padding: "1px 6px", fontWeight: 600 }}>INCOMPLETE</span>}
        </div>
        {dtasks.length > 0 ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: matchTasks.length ? 4 : 0 }}>
              <span style={{ fontSize: 10, color: pCol, fontWeight: 700 }}>{pct}%</span>
              <div style={{ flex: 1, height: 4, background: C.lgray, borderRadius: 2, overflow: "hidden", maxWidth: 100 }}>
                <div style={{ height: "100%", width: `${pct}%`, background: pCol, borderRadius: 2 }} />
              </div>
              <span style={{ fontSize: 10, color: C.gray }}>{doneC}/{dtasks.length} task{dtasks.length !== 1 ? "s" : ""}</span>
            </div>
            {(matchTasks.length > 0 ? matchTasks : dtasks).slice(0, 3).map((t, ti) => {
              const priCol = TASK_PRIS.find(p => p.label === t.priority)?.col || C.gray;
              const st     = TASK_STATS.find(s => s.label === t.status) || TASK_STATS[0];
              return (
                <div key={ti} style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 2 }}>
                  <span style={{ width: 5, height: 5, borderRadius: "50%", background: priCol, flexShrink: 0 }} />
                  <span style={{ fontSize: 10, color: C.off, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.task || "(unnamed)"}</span>
                  <span style={{ fontSize: 9, color: st.fg, background: st.bg, borderRadius: 4, padding: "1px 6px", flexShrink: 0, fontWeight: 600 }}>{t.status.split(" ").slice(1).join(" ")}</span>
                </div>
              );
            })}
            {dtasks.length > 3 && <span style={{ fontSize: 9, color: C.gray, marginTop: 2, display: "block" }}>+{dtasks.length - 3} more</span>}
          </>
        ) : (
          <span style={{ fontSize: 10, color: C.lgray, fontStyle: "italic" }}>no tasks added yet</span>
        )}
      </div>
      {dtasks.length > 0 && (
        <div style={{
          width: 34, height: 34, borderRadius: "50%", flexShrink: 0, position: "relative",
          background: `conic-gradient(${pCol} ${pct * 3.6}deg,#2a2a3e 0deg)`,
        }}>
          <div style={{
            position: "absolute", inset: 5, borderRadius: "50%", background: "#14142A",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <span style={{ fontSize: 8, fontWeight: 800, color: pCol, lineHeight: 1 }}>{pct}</span>
          </div>
        </div>
      )}
      {isCur && <span style={{ fontSize: 9, color: C.lgray, flexShrink: 0, letterSpacing: .5 }}>↵</span>}
    </div>
  );
}

export default memo(DayRow);
