import { useState, useRef } from "react";
import { C } from "../constants";
import { MAX_IMPORT_BYTES } from "../storage";

export default function ProfileManager({
  profiles, activeId, onSwitch, onCreate, onDelete, onReset,
  onImport, onClose, onRename, bin, onRestore, onPermDelete, onEmptyBin, onExport, error,
}) {
  const [newName,   setNewName]   = useState("");
  const [editId,    setEditId]    = useState(null);
  const [editName,  setEditName]  = useState("");
  const [importErr, setImportErr] = useState("");
  const [confirm,   setConfirm]   = useState(null);
  const [pmTab,     setPmTab]     = useState("profiles");
  const fileRef = useRef(null);

  const btnBase = { fontFamily: "inherit", cursor: "pointer", borderRadius: 8, fontSize: 11, fontWeight: 600, padding: "5px 12px", transition: "all .12s" };

  const handleImportFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      setImportErr("Profile files must be 2 MB or smaller.");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      try { onImport(ev.target.result); setImportErr(""); }
      catch (err) { setImportErr("Invalid file: " + err.message); }
    };
    reader.onerror = () => setImportErr("Could not read this file. Please try again.");
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="modal-overlay darkest"
      role="dialog" aria-modal="true" aria-label="Profile manager"
      onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="pm-modal-content">
        {/* Header */}
        <div className="pm-header">
          <div className="pm-title-row">
            <span className="pm-title-icon">👤</span>
            <div>
              <div className="pm-title-text">PROFILES</div>
              <div className="pm-title-desc">Each profile has completely independent data</div>
            </div>
            <button onClick={onClose} style={{ ...btnBase, marginLeft: "auto", background: C.deep, color: C.gray, border: `1px solid ${C.border}` }}>✕ Close</button>
          </div>
          <div className="pm-tabs">
            {[["profiles", "👤 Profiles"], ["bin", `🗑 Bin${bin.length > 0 ? " (" + bin.length + ")" : ""}`]].map(([id, label]) => (
              <div
                key={id}
                onClick={() => setPmTab(id)}
                className={`pm-tab-btn${pmTab === id ? " active" : ""}`}
              >
                {label}
              </div>
            ))}
          </div>
        </div>

        <div className="pm-body">
          {error && <div role="alert" style={{ color: C.red }}>{error}</div>}
          {pmTab === "profiles" && (<>
            {profiles.map(prof => {
              const isActive  = prof.id === activeId;
              const isEditing = editId === prof.id;
              return (
                <div
                  key={prof.id}
                  className={`pm-profile-card${isActive ? " active" : ""}`}
                >
                  <div className={`pm-profile-dot${isActive ? " active" : ""}`} />
                  <div className="pm-profile-details">
                    {isEditing ? (
                      <input autoFocus value={editName} onChange={e => setEditName(e.target.value)}
                        onBlur={() => { if (editName.trim()) onRename(prof.id, editName.trim()); setEditId(null); }}
                        onKeyDown={e => { if (e.key === "Enter" && editName.trim()) { onRename(prof.id, editName.trim()); setEditId(null); } if (e.key === "Escape") setEditId(null); }}
                        style={{ background: "transparent", border: `1px solid ${C.neon}`, color: C.white,
                          fontSize: 13, padding: "3px 8px", borderRadius: 6, outline: "none", width: "100%", fontFamily: "inherit" }} />
                    ) : (
                      <div className="pm-profile-name-row">
                        <span className={`pm-profile-name${isActive ? " active" : ""}`}>{prof.name}</span>
                        {isActive && <span className="pm-profile-badge">ACTIVE</span>}
                      </div>
                    )}
                    <div className="pm-profile-date">
                      Created {new Date(prof.createdAt).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}
                    </div>
                  </div>
                  <div className="pm-profile-actions">
                    {!isActive && <button onClick={() => onSwitch(prof.id)} style={{ ...btnBase, background: C.purple, color: C.white, border: `1px solid ${C.purp2}` }}>Switch</button>}
                    <button onClick={() => { setEditId(prof.id); setEditName(prof.name); }} style={{ ...btnBase, background: C.deep, color: C.off, border: `1px solid ${C.border}` }}>✎ Rename</button>
                    <button onClick={() => onExport(prof.id, prof.name)} style={{ ...btnBase, background: "#0d2e14", color: C.lime, border: `1px solid ${C.lime}44` }}>⬇ Export</button>
                    <button onClick={() => setConfirm({ type: "reset", id: prof.id, name: prof.name })} style={{ ...btnBase, background: "#2D1B00", color: C.orange, border: `1px solid ${C.orange}44` }}>↺ Reset</button>
                    {profiles.length > 1 && (
                      <button onClick={() => setConfirm({ type: "delete", id: prof.id, name: prof.name })}
                        style={{ ...btnBase, background: "#3D0F0F", color: C.red, border: `1px solid ${C.red}44` }}
                        title="Move to bin">🗑</button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Create */}
            <div className="pm-card-section active">
              <div className="pm-card-title">＋ NEW PROFILE</div>
              <div className="d-flex" style={{ gap: 8 }}>
                <input value={newName} onChange={e => setNewName(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && newName.trim() && (onCreate(newName.trim()), setNewName(""))}
                  placeholder="Profile name…"
                  style={{ flex: 1, background: C.panel, border: `1px solid ${C.border}`, color: C.white,
                    fontSize: 12, padding: "7px 12px", borderRadius: 8, outline: "none", fontFamily: "inherit" }}
                  onFocus={e => e.target.style.borderColor = C.neon} onBlur={e => e.target.style.borderColor = C.border} />
                <button disabled={!newName.trim()} onClick={() => { if (newName.trim()) { onCreate(newName.trim()); setNewName(""); } }}
                  style={{ ...btnBase, background: newName.trim() ? C.purple : C.lgray, color: C.white,
                    border: `1px solid ${newName.trim() ? C.purp2 : C.border}`, padding: "7px 16px", fontSize: 12 }}>
                  Create
                </button>
              </div>
            </div>

            {/* Import */}
            <div className="pm-card-section">
              <div className="pm-card-title import">⬆ IMPORT PROFILE</div>
              <div className="d-flex align-center" style={{ gap: 8 }}>
                <input ref={fileRef} type="file" accept=".json" onChange={handleImportFile} style={{ display: "none" }} />
                <button onClick={() => fileRef.current?.click()} style={{ ...btnBase, background: C.panel, color: C.off, border: `1px solid ${C.border}`, padding: "7px 16px", fontSize: 12 }}>
                  Choose JSON file…
                </button>
                <span className="pm-profile-date" style={{ marginTop: 0 }}>Import a previously exported profile</span>
              </div>
              {importErr && <div style={{ fontSize: 10, color: C.red, marginTop: 6 }}>⚠ {importErr}</div>}
            </div>
          </>)}

          {pmTab === "bin" && (<>
            <div className="d-flex align-center" style={{ gap: 10, marginBottom: 4 }}>
              <div className="pm-bin-info">
                Deleted profiles are kept here. Restore them to recover all data, or permanently delete to free space.
              </div>
              {bin.length > 0 && (
                <button onClick={() => setConfirm({ type: "emptyBin" })}
                  style={{ ...btnBase, background: "#3D0F0F", color: C.red, border: `1px solid ${C.red}44`, whiteSpace: "nowrap" }}>
                  🗑 Empty Bin
                </button>
              )}
            </div>

            {bin.length === 0 && (
              <div className="text-center" style={{ padding: "40px 20px" }}>
                <div style={{ fontSize: 40, marginBottom: 12, opacity: .4 }}>🗑</div>
                <div style={{ color: C.gray, fontSize: 13 }}>Bin is empty</div>
                <div style={{ color: C.lgray, fontSize: 10, marginTop: 4 }}>Deleted profiles will appear here</div>
              </div>
            )}

            {bin.map(item => {
              const ago = (() => {
                const diff = Date.now() - item.deletedAt;
                const mins = Math.floor(diff / 60000);
                if (mins < 1) return "just now";
                if (mins < 60) return `${mins}m ago`;
                const hrs = Math.floor(mins / 60);
                if (hrs < 24) return `${hrs}h ago`;
                return `${Math.floor(hrs / 24)}d ago`;
              })();
              const habitCount = (item.habits || []).length;
              const taskMonths = Object.keys(item.tasks || {}).length;
              return (
                <div key={item.deletedAt} className="pm-profile-card">
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "rgba(239,68,68,.1)",
                    border: `1px solid ${C.red}33`, display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 18, flexShrink: 0 }}>🗑</div>
                  <div className="pm-profile-details">
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.off, marginBottom: 2 }}>{item.name}</div>
                    <div className="d-flex flex-wrap" style={{ gap: 10 }}>
                      <span className="pm-profile-date" style={{ marginTop: 0 }}>🗓 Deleted {ago}</span>
                      {habitCount > 0 && <span style={{ fontSize: 9, color: C.lgray }}>📋 {habitCount} habits</span>}
                      {taskMonths > 0 && <span style={{ fontSize: 9, color: C.lgray }}>✅ {taskMonths} months of tasks</span>}
                    </div>
                  </div>
                  <div className="d-flex" style={{ gap: 6 }}>
                    <button onClick={() => onRestore(item)}
                      style={{ ...btnBase, background: "#0d2e14", color: C.lime, border: `1px solid ${C.lime}44`, padding: "6px 12px" }}>
                      ↩ Restore
                    </button>
                    <button onClick={() => setConfirm({ type: "permDelete", deletedAt: item.deletedAt, name: item.name })}
                      style={{ ...btnBase, background: "#3D0F0F", color: C.red, border: `1px solid ${C.red}44`, padding: "6px 10px" }}>
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </>)}
        </div>

        {/* Confirm overlay */}
        {confirm && (
          <div className="pm-confirm-overlay">
            <div className={`pm-confirm-box${confirm.type === "delete" || confirm.type === "permDelete" || confirm.type === "emptyBin" ? " danger" : " warning"}`}>
              <div className="pm-confirm-icon">
                {confirm.type === "reset" ? "↺" : confirm.type === "emptyBin" ? "🗑🗑" : "🗑"}
              </div>
              <div className="pm-confirm-title">
                {confirm.type === "delete"     ? "MOVE TO BIN?"
                 : confirm.type === "reset"     ? "RESET PROFILE?"
                 : confirm.type === "permDelete" ? "DELETE FOREVER?"
                 :                                 "EMPTY THE BIN?"}
              </div>
              <div className="pm-confirm-desc">
                {confirm.type === "delete"
                  ? `"${confirm.name}" will be moved to the Bin. You can restore it later.`
                  : confirm.type === "reset"
                  ? `All data in "${confirm.name}" will be cleared. The profile stays.`
                  : confirm.type === "permDelete"
                  ? `"${confirm.name}" will be permanently deleted. This cannot be undone.`
                  : `All ${bin.length} item${bin.length !== 1 ? "s" : ""} in the bin will be permanently deleted.`}
              </div>
              <div className="d-flex justify-center" style={{ gap: 10 }}>
                <button onClick={() => setConfirm(null)}
                  style={{ ...btnBase, background: C.deep, color: C.gray, border: `1px solid ${C.border}`, padding: "8px 18px" }}>
                  Cancel
                </button>
                <button onClick={() => {
                  if      (confirm.type === "delete")     onDelete(confirm.id);
                  else if (confirm.type === "reset")      onReset(confirm.id);
                  else if (confirm.type === "permDelete") onPermDelete(confirm.deletedAt);
                  else if (confirm.type === "emptyBin")   onEmptyBin();
                  setConfirm(null);
                }} style={{
                  ...btnBase, padding: "8px 18px",
                  background: confirm.type === "reset" ? "#7a3c00" : "#7f1d1d",
                  color: confirm.type === "reset" ? C.orange : C.red,
                  border: `1px solid ${confirm.type === "reset" ? C.orange : C.red}`,
                }}>
                  {confirm.type === "delete"     ? "Move to Bin"
                   : confirm.type === "reset"     ? "Reset Data"
                   : confirm.type === "permDelete" ? "Delete Forever"
                   :                                 "Empty Bin"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
