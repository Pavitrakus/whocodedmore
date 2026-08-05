"use client";

import { useState } from "react";

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="w-full rounded-xl border border-[var(--mint)]/40 bg-black/40 px-6 py-6 text-center font-mono text-3xl tracking-[0.2em] text-[var(--mint)] transition hover:bg-black/60"
    >
      {code}
      <div className="mt-2 text-xs tracking-normal text-[var(--muted)]">
        {copied ? "copied" : "click to copy"}
      </div>
    </button>
  );
}
