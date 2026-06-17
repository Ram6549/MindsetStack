import { memo } from "react";
import { C } from "../constants";

function ConfirmModal({ title, message, details, onConfirm, onCancel, danger = true }) {
  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="confirm-modal" style={{ border: `1px solid ${danger ? C.red : C.purp2}` }}>
        <div className="confirm-modal-title" style={{ color: danger ? C.red : C.neon }}>
          {title}
        </div>
        <div className="confirm-modal-body">{message}</div>
        {details && (
          <div style={{
            background: C.panel, borderRadius: 8, padding: "10px 14px", marginBottom: 16,
            maxHeight: 160, overflowY: "auto", border: `1px solid ${C.border}`
          }}>
            {details.map((d, i) => (
              <div key={i} style={{
                fontSize: 12, color: C.gray, padding: "3px 0",
                borderBottom: i < details.length - 1 ? `1px solid ${C.border}` : "none"
              }}>
                {d}
              </div>
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button
            onClick={onCancel}
            className="btn-icon"
            aria-label="Cancel"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            aria-label={danger ? "Confirm delete" : "Confirm"}
            style={{
              background: danger ? "#7f1d1d" : C.purple,
              color: C.white,
              border: `1px solid ${danger ? C.red : C.purp2}`,
              borderRadius: 8, padding: "9px 20px",
              fontSize: 12, fontWeight: 700,
              cursor: "pointer", fontFamily: "inherit"
            }}
          >
            {danger ? "Yes, Delete" : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(ConfirmModal);
