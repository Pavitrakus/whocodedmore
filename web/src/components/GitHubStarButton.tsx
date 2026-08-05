"use client";

import { GITHUB_URL } from "@/lib/site";

export function GitHubStarButton({
  compact,
  className = "",
  labelClassName = "",
}: {
  compact?: boolean;
  className?: string;
  /** Extra classes for the text label (e.g. hide on mobile) */
  labelClassName?: string;
}) {
  return (
    <a
      href={GITHUB_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={
        className ||
        (compact
          ? "inline-flex h-8 items-center gap-1.5 border border-[var(--line)] bg-[#0a0a0a] px-2.5 text-[12px] text-[var(--muted)] transition hover:border-[#444] hover:text-white"
          : "btn-outline inline-flex w-full shrink-0 items-center justify-center gap-2 sm:w-auto sm:flex-1")
      }
      aria-label="Star on GitHub"
    >
      <GitHubMark className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      {compact ? (
        <span className={labelClassName || undefined}>Star</span>
      ) : (
        <>
          <span className="sm:hidden">Star</span>
          <span className="hidden sm:inline">Star on GitHub</span>
          <span className={`hidden text-[var(--muted)] md:inline ${labelClassName}`}>
            · open source
          </span>
        </>
      )}
    </a>
  );
}

function GitHubMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
