import { memo, forwardRef } from "react";
import { C, MONTHS, TASK_PRIS, TASK_STATS } from "../constants";

const HoverCard = forwardRef(function HoverCard({ item }, ref) {
  if (!item) return null;
  const { d, dow, dowS, isToday, dtasks, doneC, pct, m, y } = item;
  const pCol = pct === 100 ? C.lime : pct >= 50 ? C.gold : pct > 0 ? C.orange : C.lgray;
  const statCounts = TASK_STATS
    .map(s => ({ ...s, count: dtasks.filter(t => t.status === s.label).length }))
    .filter(s => s.count > 0);

  return (
    <div
      ref={ref}
      style={{
        position: "fixed", top: 0, left: 0, zIndex: 99999, pointerEvents: "none",
        width: 270, opacity: 0, transition: "opacity .08s",
        background: "#0D0D20", border: `1px solid ${C.purp2}`, borderRadius: 14,
        boxShadow: `0 20px 60px rgba(0,0,0,.96),0 0 0 1px ${C.purp2}33`,
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div style={{
        background: isToday ? C.purple : "linear-gradient(135deg,#1A1A3E,#0D0D20)",
        padding: "11px 14px", borderBottom: `1px solid ${C.border}`,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 10, flexShrink: 0,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            background: isToday ? "rgba(255,255,255,.15)" : "rgba(168,85,247,.15)",
            border: `1px solid ${isToday ? C.neon : C.purp2}`,
          }}>
            <span style={{ fontSize: 7, color: isToday ? C.neon : C.lgray, fontWeight: 700, letterSpacing: .5 }}>{dowS.toUpperCase()}</span>
            <span style={{ fontSize: 22, fontWeight: 900, color: C.white, lineHeight: 1.1 }}>{d}</span>
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.white, lineHeight: 1.3 }}>{dow}</div>
            <div style={{ fontSize: 10, color: isToday ? C.neon + "bb" : C.lgray }}>{MONTHS[m]} {y}</div>
            {isToday && <div style={{ fontSize: 8, color: C.neon, fontWeight: 700, marginTop: 2, letterSpacing: .5 }}>● TODAY</div>}
          </div>
        </div>
      </div>

      {/* Body */}
      {dtasks.length > 0 ? (
        <div style={{ padding: "10px 14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <div style={{
              width: 36, height: 36, borderRadius: "50%", flexShrink: 0, position: "relative",
              background: `conic-gradient(${pCol} ${pct * 3.6}deg,#1A1A3E 0deg)`,
            }}>
              <div style={{
                position: "absolute", inset: 5, borderRadius: "50%", background: "#0D0D20",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <span style={{ fontSize: 8, fontWeight: 900, color: pCol }}>{pct}%</span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: pCol }}>{pct}% complete</div>
              <div style={{ fontSize: 10, color: C.gray }}>{doneC}/{dtasks.length} task{dtasks.length !== 1 ? "s" : ""}</div>
            </div>
          </div>
          {statCounts.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 8 }}>
              {statCounts.map((s, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: `${Math.max(6, Math.round(s.count / dtasks.length * 55))}px`, height: 4, background: s.fg, borderRadius: 2 }} />
                  <span style={{ fontSize: 9, color: s.fg, fontWeight: 600 }}>{s.count}</span>
                  <span style={{ fontSize: 9, color: C.gray }}>{s.label.split(" ").slice(1).join(" ")}</span>
                </div>
              ))}
            </div>
          )}
          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 6, display: "flex", flexDirection: "column", gap: 3 }}>
            {dtasks.slice(0, 4).map((t, ti) => {
              const priCol = TASK_PRIS.find(p => p.label === t.priority)?.col || C.gray;
              const isDone = t.status === "✅ Done";
              return (
                <div key={ti} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 5, height: 5, borderRadius: "50%", background: priCol, flexShrink: 0 }} />
                  <span style={{
                    fontSize: 10, color: isDone ? C.lgray : C.off, flex: 1,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    textDecoration: isDone ? "line-through" : "none",
                  }}>{t.task || "(unnamed)"}</span>
                </div>
              );
            })}
            {dtasks.length > 4 && <span style={{ fontSize: 9, color: C.lgray, paddingLeft: 10 }}>+{dtasks.length - 4} more…</span>}
          </div>
        </div>
      ) : (
        <div style={{ padding: "16px 14px", textAlign: "center" }}>
          <div style={{ fontSize: 24, marginBottom: 6 }}>📋</div>
          <div style={{ fontSize: 11, color: C.gray, marginBottom: 3 }}>No tasks for this day</div>
          <div style={{ fontSize: 10, color: C.lgray }}>Click to open and add tasks</div>
        </div>
      )}

      <div style={{
        padding: "6px 14px", background: "rgba(168,85,247,.08)",
        borderTop: `1px solid ${C.border}`,
        display: "flex", alignItems: "center", gap: 5,
      }}>
        <span style={{ fontSize: 10, color: C.neon }}>↵</span>
        <span style={{ fontSize: 10, color: C.lgray }}>Click to jump to this day</span>
      </div>
    </div>
  );
});

export default memo(HoverCard);
