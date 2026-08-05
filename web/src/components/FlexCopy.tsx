"use client";

import { useState } from "react";

/** One-tap flex text for chats / tweets. */
export function FlexCopy({
  handle,
  lines,
  tokens,
  water,
  rank,
}: {
  handle: string;
  lines: string;
  tokens: string;
  water: string;
  rank: number;
}) {
  const [copied, setCopied] = useState(false);
  const text = `@{handle} on whocodedmore · #${rank}
${lines} lines · ${tokens} tokens · ${water} water
https://whocodedmore.com/u/${handle}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="border border-[var(--line)] bg-[#050505] p-4 sm:p-5">
      <h2 className="text-[13px] text-white">Flex text</h2>
      <p className="mt-1 text-[12px] text-[var(--muted)]">
        Copy a clean one-liner for group chats.
      </p>
      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap border border-[var(--line)] bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-[var(--muted)]">
        {text}
      </pre>
      <button
        type="button"
        onClick={copy}
        className="btn-outline mt-3 !h-9 !text-[12px]"
      >
        {copied ? "Copied" : "Copy flex"}
      </button>
    </div>
  );
}
