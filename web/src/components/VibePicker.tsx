"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { VIBES, type VibeId } from "@/lib/avatars";

export function VibePicker({ initial }: { initial: VibeId | null }) {
  const router = useRouter();
  const [vibe, setVibe] = useState<VibeId | null>(initial);
  const [pending, start] = useTransition();

  function pick(next: VibeId | null) {
    setVibe(next);
    start(async () => {
      await fetch("/api/profile/vibe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vibe: next }),
      });
      router.refresh();
    });
  }

  return (
    <div className="border border-[var(--line)] bg-[#050505] p-4 sm:p-5">
      <h2 className="text-[13px] text-white">Right now</h2>
      <p className="mt-1 text-[12px] text-[var(--muted)]">
        A tiny status on your public profile. Pure vibes.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {VIBES.map((v) => {
          const active = vibe === v.id;
          return (
            <button
              key={v.id}
              type="button"
              disabled={pending}
              onClick={() => pick(active ? null : v.id)}
              className={
                active
                  ? "border border-white bg-white px-2.5 py-1.5 text-[11px] text-black"
                  : "border border-[var(--line)] px-2.5 py-1.5 text-[11px] text-[var(--muted)] transition hover:border-[#444] hover:text-white"
              }
            >
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
