"use client";

import { useCallback, useEffect, useState } from "react";

const MIN = 280;
const MAX = 480;
const DEFAULT = 360;
const KEY = "wcm-profile-rail";

export function ResizableProfileRail({
  children,
}: {
  children: React.ReactNode;
}) {
  const [width, setWidth] = useState(DEFAULT);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(KEY));
      if (saved >= MIN && saved <= MAX) setWidth(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const onMove = useCallback((clientX: number) => {
    const next = Math.min(MAX, Math.max(MIN, clientX));
    setWidth(next);
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => onMove(e.clientX);
    const up = () => {
      setDragging(false);
      try {
        localStorage.setItem(KEY, String(width));
      } catch {
        /* ignore */
      }
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [dragging, onMove, width]);

  // Persist width when drag ends via width snapshot
  useEffect(() => {
    if (dragging) return;
    try {
      localStorage.setItem(KEY, String(width));
    } catch {
      /* ignore */
    }
  }, [dragging, width]);

  return (
    <>
      <aside
        className="relative hidden min-w-0 border-r border-[var(--line)] lg:block"
        style={{ width, flexShrink: 0 }}
      >
        <div className="h-full overflow-y-auto p-5 lg:py-8 lg:pl-6 lg:pr-5">
          {children}
        </div>
        <button
          type="button"
          aria-label="Resize profile panel"
          title="Drag to resize"
          onPointerDown={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          className={`absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize touch-none ${
            dragging ? "bg-[var(--mint)]/30" : "hover:bg-[var(--mint)]/20"
          }`}
        >
          <span className="absolute left-1/2 top-1/2 h-10 w-px -translate-x-1/2 -translate-y-1/2 bg-[var(--line)]" />
        </button>
      </aside>

      {/* Mobile / tablet: full-width stacked card */}
      <div className="min-w-0 overflow-x-hidden border-b border-[var(--line)] p-3 sm:p-5 lg:hidden">
        {children}
      </div>
    </>
  );
}
