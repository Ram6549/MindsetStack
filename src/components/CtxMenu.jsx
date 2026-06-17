import { memo, useEffect, useRef } from "react";
import { C } from "../constants";

function CtxMenu({ x, y, items, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    // Use a small delay so the click that opened the menu doesn't immediately close it
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    // requestAnimationFrame avoids catching the opening click
    const rafId = requestAnimationFrame(() => {
      document.addEventListener("mousedown", handler);
    });
    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("mousedown", handler);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="ctx-menu"
      role="menu"
      aria-label="Context menu"
      style={{ top: y, left: x }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((item, i) =>
        item.divider ? (
          <div key={i} className="ctx-menu-divider" />
        ) : (
          <div
            key={i}
            role="menuitem"
            tabIndex={0}
            className="ctx-menu-item"
            style={{ color: item.col || C.off }}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => { item.action(); onClose(); }}
            onKeyDown={(e) => { if (e.key === "Enter") { item.action(); onClose(); } }}
          >
            <span style={{ fontSize: 15 }}>{item.icon}</span>
            {item.label}
          </div>
        )
      )}
    </div>
  );
}

export default memo(CtxMenu);
