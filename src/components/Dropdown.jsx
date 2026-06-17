import { memo, useState, useEffect, useRef } from "react";
import { C } from "../constants";

function Dropdown({ value, opts, onChange, color, bg, bold }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const sel = opts.find(o => o.v === value) || opts[0];

  return (
    <div ref={ref} style={{ position: "relative", width: "100%", height: "100%" }}>
      <div
        className="dropdown-trigger"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        tabIndex={0}
        onClick={(e) => { e.stopPropagation(); setOpen(p => !p); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(p => !p); } }}
        style={{
          color: color || C.off,
          fontWeight: bold ? 600 : 400,
          background: bg || "transparent",
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
          {sel.l}
        </span>
      </div>
      {open && (
        <div className="dropdown-panel" role="listbox">
          {opts.map(o => (
            <div
              key={o.v}
              role="option"
              aria-selected={o.v === value}
              className={`dropdown-option${o.v === value ? " active" : ""}`}
              style={{ color: o.c || C.off }}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => { onChange(o.v); setOpen(false); }}
            >
              {o.l}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default memo(Dropdown);
