"use client";

import { useEffect, useState } from "react";

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 600);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <div className="rounded-lg border border-white/8 bg-white/[0.02] p-3">
      <div className="text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
        {label}
      </div>
      <div
        className={`mt-1 font-mono text-lg text-white transition ${
          flash ? "text-[var(--mint)]" : ""
        }`}
      >
        {value}
      </div>
      {hint ? (
        <div className="mt-1 text-[11px] text-[var(--muted)]">{hint}</div>
      ) : null}
    </div>
  );
}
