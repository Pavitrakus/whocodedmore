"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  AVATAR_GITHUB,
  AVATAR_OPTIONS,
  avatarUrlForId,
  matchAvatarId,
} from "@/lib/avatars";

export function AvatarPicker({
  currentUrl,
  githubUrl,
}: {
  currentUrl?: string | null;
  githubUrl?: string | null;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState(matchAvatarId(currentUrl));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function pick(id: string) {
    setError(null);
    setSelected(id);
    start(async () => {
      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarId: id }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error || "Could not update avatar");
        return;
      }
      router.refresh();
    });
  }

  const options = [
    {
      id: AVATAR_GITHUB,
      label: "GitHub",
      url: githubUrl || avatarUrlForId(AVATAR_GITHUB),
    },
    ...AVATAR_OPTIONS.map((a) => ({
      id: a.id,
      label: a.label,
      url: avatarUrlForId(a.id),
    })),
  ];

  return (
    <div className="border border-[var(--line)] bg-[#050505] p-4 sm:p-5">
      <h2 className="text-[13px] text-white">Avatar</h2>
      <p className="mt-1 text-[12px] text-[var(--muted)]">
        Pick a face for the board. Same style as the early crowd.
      </p>
      <div className="mt-4 grid grid-cols-4 gap-2.5 sm:grid-cols-8">
        {options.map((opt) => {
          const active = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={pending}
              onClick={() => pick(opt.id)}
              title={opt.label}
              className={`group flex flex-col items-center gap-1.5 p-1 transition ${
                active ? "opacity-100" : "opacity-70 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={opt.url}
                alt=""
                width={48}
                height={48}
                className={`h-12 w-12 border object-cover ${
                  active
                    ? "border-[var(--mint)]"
                    : "border-[var(--line)] group-hover:border-[#444]"
                }`}
              />
              <span
                className={`text-[10px] ${
                  active ? "text-[var(--mint)]" : "text-[var(--muted)]"
                }`}
              >
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
      {error ? (
        <p className="mt-2 text-[12px] text-red-400">{error}</p>
      ) : pending ? (
        <p className="mt-2 text-[12px] text-[var(--muted)]">Saving…</p>
      ) : null}
    </div>
  );
}
