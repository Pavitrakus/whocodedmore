"use client";

export function ShareActions({ handle }: { handle: string }) {
  const path = `/u/${handle}`;

  function absoluteUrl() {
    if (typeof window !== "undefined") {
      return `${window.location.origin}${path}`;
    }
    return `https://whocodedmore.com${path}`;
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(absoluteUrl());
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <a
        href={`/api/card?handle=${encodeURIComponent(handle)}&format=wide`}
        download={`whocodedmore-${handle}.svg`}
        className="rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90"
      >
        Download share card
      </a>
      <button
        type="button"
        onClick={copyLink}
        className="rounded-md border border-white/15 px-4 py-2 text-sm text-white transition hover:border-[var(--mint)]/50"
      >
        Copy profile link
      </button>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
          `Check my lines on whocodedmore → https://whocodedmore.com/u/${handle}`
        )}`}
        target="_blank"
        rel="noreferrer"
        className="rounded-md border border-white/15 px-4 py-2 text-sm text-[var(--muted)] transition hover:text-white"
      >
        Share on X
      </a>
    </div>
  );
}
