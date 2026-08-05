"use client";

import { useEffect, useRef, useState } from "react";
import { formatLiters } from "@/lib/site";
import {
  glassesFromLiters,
  humanDaysFromLiters,
  niceNum,
} from "@/lib/water-quips";

type LiveTotals = {
  lines: number;
  devs: number;
  tokens: number;
  spend: number;
  water: number;
};

function useCountUp(target: number, dur = 900) {
  const [value, setValue] = useState(0);
  const shown = useRef(0);

  useEffect(() => {
    if (target <= 0) {
      shown.current = 0;
      setValue(0);
      return;
    }
    const from =
      shown.current > 0 && shown.current < target
        ? shown.current
        : Math.max(0, target * 0.9);
    const start = performance.now();
    let raf = 0;
    const frame = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = from + (target - from) * eased;
      setValue(next);
      if (p < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        shown.current = target;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [target, dur]);

  return value;
}

/** Live glasses / human-days ticker tied to board water totals. */
export function LiveWaterFun({
  initialWater,
}: {
  initialWater: number;
}) {
  const [water, setWater] = useState(initialWater);
  const glasses = useCountUp(glassesFromLiters(water), 1100);
  const days = useCountUp(humanDaysFromLiters(water), 1100);
  const litersAnim = useCountUp(water, 1100);

  useEffect(() => {
    setWater(initialWater);
  }, [initialWater]);

  useEffect(() => {
    let alive = true;
    async function tick() {
      try {
        const res = await fetch("/api/board/live", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as LiveTotals;
        if (!alive) return;
        if (typeof data.water === "number" && data.water >= 0) {
          setWater(data.water);
        }
      } catch {
        /* ignore */
      }
    }
    const id = window.setInterval(tick, 20_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  if (water <= 0) {
    return (
      <div className="border border-[var(--line)] bg-black/40 px-3 py-3">
        <p className="text-[11px] leading-relaxed text-[var(--muted)]">
          Sync once and the board starts counting glasses of water burned on AI.
        </p>
      </div>
    );
  }

  return (
    <div className="border border-[var(--water)]/30 bg-[var(--water)]/[0.07] px-3 py-3.5 sm:px-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--water)]">
          Water, realized
        </p>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[var(--water)]">
          <span className="live-tick h-1.5 w-1.5 bg-[var(--water)]" />
          live
        </span>
      </div>
      <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <div className="font-mono text-2xl tabular-nums text-[var(--water)] sm:text-[1.65rem]">
            {niceNum(glasses)}
          </div>
          <p className="mt-0.5 text-[12px] text-[#9db8d4]">
            glasses of water so far
          </p>
        </div>
        <div className="min-w-0">
          <div className="font-mono text-2xl tabular-nums text-[var(--water)] sm:text-[1.65rem]">
            {niceNum(days)}
          </div>
          <p className="mt-0.5 text-[12px] text-[#9db8d4]">
            human drinking-days
          </p>
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-[var(--muted)]">
        Board total {formatLiters(litersAnim)}. When someone syncs more tokens,
        these glasses climb too.
      </p>
    </div>
  );
}
