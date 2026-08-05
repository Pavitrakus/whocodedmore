"use client";

import { useState, useTransition } from "react";

export function PrivacyToggle({ initialPublic }: { initialPublic: boolean }) {
  const [isPublic, setIsPublic] = useState(initialPublic);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    const next = !isPublic;
    setError(null);
    start(async () => {
      const res = await fetch("/api/profile/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_public: next }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error || "Could not update privacy");
        return;
      }
      setIsPublic(next);
    });
  }

  return (
    <div className="border border-[var(--line)] bg-[#050505] p-5">
      <h2 className="text-[13px] text-white">Board visibility</h2>
      <p className="mt-1 text-[12px] text-[var(--muted)]">
        When private, your profile drops off the public board and{" "}
        <code className="text-white">/u/…</code> pages.
      </p>
      <button
        type="button"
        disabled={pending}
        onClick={toggle}
        className="btn-outline mt-4 !h-9 !text-[12px]"
      >
        {pending
          ? "Saving…"
          : isPublic
            ? "Make private"
            : "Make public"}
      </button>
      {error ? (
        <p className="mt-2 text-[12px] text-red-400">{error}</p>
      ) : (
        <p className="mt-2 text-[12px] text-[var(--muted)]">
          Currently {isPublic ? "public" : "private"}
        </p>
      )}
    </div>
  );
}
