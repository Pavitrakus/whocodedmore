"use client";

import { useState } from "react";

export function CopyCommand({
  command = "npx whocodedmore@latest",
}: {
  command?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className="flex w-full min-w-0 items-center justify-between gap-3 overflow-hidden border border-[#2a2a2a] bg-[#111] px-3 py-3 text-left font-mono text-[12px] text-white transition hover:border-[#444] sm:gap-4 sm:px-4 sm:text-[13px]"
    >
      <span className="min-w-0 truncate">
        <span className="text-[var(--muted)]">$ </span>
        {command}
      </span>
      <span className="shrink-0 text-[11px] text-[var(--muted)]">
        {copied ? "copied" : "copy"}
      </span>
    </button>
  );
}
