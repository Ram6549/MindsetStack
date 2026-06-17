import { memo } from "react";
import { C } from "../constants";

function DuplicateWarning({ onContinue, onClose }) {
  return (
    <div className="modal-overlay darkest" role="alertdialog" aria-label="Duplicate window warning"
      style={{ animation: "gdsIn .2s cubic-bezier(.2,.8,.3,1)" }}>
      <div style={{
        background: "#12122A", border: `2px solid ${C.orange}`, borderRadius: 20,
        width: 480, maxWidth: "92vw", overflow: "hidden",
        boxShadow: `0 32px 100px rgba(0,0,0,.98), 0 0 60px ${C.orange}22`,
      }}>
        <div style={{ height: 4, background: `linear-gradient(90deg,${C.orange},${C.gold},${C.orange})` }} />
        <div style={{ padding: "28px 32px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14, background: "rgba(249,115,22,.15)",
              border: `1px solid ${C.orange}44`, display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 26, flexShrink: 0,
            }}>⚠️</div>
            <div>
              <div style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 26, color: C.orange, letterSpacing: 2, lineHeight: 1 }}>
                ALREADY RUNNING
              </div>
              <div style={{ fontSize: 10, color: C.gray, marginTop: 3, letterSpacing: .5 }}>MINDSETSTACK · DUPLICATE WINDOW</div>
            </div>
          </div>
          <div style={{
            background: "rgba(249,115,22,.07)", border: `1px solid ${C.orange}22`,
            borderRadius: 10, padding: "14px 16px", marginBottom: 18,
          }}>
            <div style={{ fontSize: 13, color: C.off, lineHeight: 1.7, marginBottom: 10 }}>
              MindsetStack is <span style={{ color: C.gold, fontWeight: 700 }}>already open</span> in another window.
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {[
                ["🔗", "Both windows share the same profile data in real time"],
                ["⚡", "Any change in one window instantly appears in the other"],
                ["💡", "You can use a different profile in each window independently"],
              ].map(([icon, text]) => (
                <div key={text} style={{ display: "flex", gap: 9, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 13, flexShrink: 0, marginTop: 1 }}>{icon}</span>
                  <span style={{ fontSize: 11, color: C.gray, lineHeight: 1.5 }}>{text}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={onContinue}
              style={{
                flex: 1, background: C.purple, color: C.white, border: `1px solid ${C.purp2}`,
                borderRadius: 10, padding: "11px 0", fontSize: 12, fontWeight: 700, cursor: "pointer",
                fontFamily: "inherit", boxShadow: `0 0 18px ${C.purple}55`, transition: "all .15s",
              }}
              onMouseEnter={e => e.currentTarget.style.background = C.purp2}
              onMouseLeave={e => e.currentTarget.style.background = C.purple}>
              ✓ Open Anyway
            </button>
            <button onClick={onClose}
              style={{
                flex: 1, background: "#3D0F0F", color: C.red, border: `1px solid ${C.red}44`,
                borderRadius: 10, padding: "11px 0", fontSize: 12, fontWeight: 700, cursor: "pointer",
                fontFamily: "inherit", transition: "all .15s",
              }}
              onMouseEnter={e => e.currentTarget.style.background = "#5D1010"}
              onMouseLeave={e => e.currentTarget.style.background = "#3D0F0F"}>
              ✕ Close This Window
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(DuplicateWarning);
