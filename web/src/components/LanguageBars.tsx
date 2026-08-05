import type { Languages } from "@/lib/types";
import { formatLines } from "@/lib/types";

export function LanguageBars({ languages }: { languages: Languages }) {
  const entries = Object.entries(languages || {}).sort((a, b) => b[1] - a[1]);
  const max = entries[0]?.[1] || 1;

  if (!entries.length) {
    return (
      <p className="text-sm text-[var(--muted)]">No language breakdown yet.</p>
    );
  }

  return (
    <ul className="space-y-3">
      {entries.map(([lang, lines]) => (
        <li key={lang}>
          <div className="mb-1 flex min-w-0 justify-between gap-2 text-sm">
            <span className="truncate">{lang}</span>
            <span className="shrink-0 font-mono text-[var(--muted)]">
              {formatLines(lines)}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden bg-white/5">
            <div
              className="h-full bg-[var(--mint)] transition-all duration-700"
              style={{ width: `${Math.max(4, (lines / max) * 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
