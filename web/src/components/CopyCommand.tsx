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
      className="flex w-full items-center justify-between gap-4 border border-[#2a2a2a] bg-[#111] px-4 py-3 text-left font-mono text-[13px] text-white transition hover:border-[#444]"
    >
      <span>
        <span className="text-[var(--muted)]">$ </span>
        {command}
      </span>
      <span className="shrink-0 text-[11px] text-[var(--muted)]">
        {copied ? "copied" : "copy"}
      </span>
    </button>
  );
}
