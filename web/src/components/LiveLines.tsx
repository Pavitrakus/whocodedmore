"use client";

import { useEffect, useState } from "react";
import { formatLines } from "@/lib/types";

/** One smooth count-up. No perpetual re-render lag. */
export function LiveLines({
  target,
  size = "hero",
}: {
  target: number;
  size?: "hero" | "compact";
}) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (target <= 0) {
      setValue(0);
      return;
    }
    const start = performance.now();
    const from = Math.floor(target * 0.88);
    const dur = 900;
    let raf = 0;
    const frame = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const display = target > 0 ? value : 0;

  return (
    <div className="min-w-0 overflow-hidden">
      <div
        className={
          size === "hero"
            ? "break-all font-mono text-[clamp(1.85rem,9vw,4.25rem)] font-medium leading-none tracking-tight text-white tabular-nums sm:break-normal sm:text-[clamp(2.5rem,5vw,4.25rem)]"
            : "font-mono text-3xl font-medium text-white tabular-nums"
        }
      >
        {formatLines(display)}
      </div>
      <div className="mt-2 flex items-center gap-2 text-[12px] text-[var(--muted)]">
        <span className="live-tick inline-block h-1.5 w-1.5 shrink-0 bg-[var(--mint)]" />
        lines counted worldwide
      </div>
    </div>
  );
}
