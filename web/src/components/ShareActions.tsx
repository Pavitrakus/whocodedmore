"use client";

import { useState } from "react";

export function ShareActions({ handle }: { handle: string }) {
  const [copied, setCopied] = useState(false);
  const path = `/u/${handle}`;
  const abs = `https://whocodedmore.com${path}`;
  const card = `/api/card?handle=${encodeURIComponent(handle)}&format=wide`;

  function absoluteUrl() {
    if (typeof window !== "undefined") {
      return `${window.location.origin}${path}`;
    }
    return abs;
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(absoluteUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <a
        href={card}
        download={`whocodedmore-${handle}.png`}
        className="btn-white !h-10 !px-4 !text-[13px]"
      >
        Download share card
      </a>
      <button
        type="button"
        onClick={copyLink}
        className="btn-outline !h-10 !px-4 !text-[13px]"
      >
        {copied ? "Copied" : "Copy profile link"}
      </button>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
          `@${handle} on whocodedmore · tokens, water, and lines of code\n${abs}`
        )}`}
        target="_blank"
        rel="noreferrer"
        className="btn-outline !h-10 !px-4 !text-[13px] text-[var(--muted)]"
      >
        Share on X
      </a>
    </div>
  );
}
