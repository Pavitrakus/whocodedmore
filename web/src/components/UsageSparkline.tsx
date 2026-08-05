import { formatCompact } from "@/lib/types";

/** Compact 60-day token sparkline for profile / account dashboards. */
export function UsageSparkline({
  daily,
}: {
  daily: { date: string; tokens: number; costUsd: number; waterLiters: number }[];
}) {
  if (!daily.length) {
    return (
      <p className="text-sm text-[var(--muted)]">
        Daily token history appears after the next CLI sync with dated agent
        logs (Cursor dashboard, Claude, Cline…).
      </p>
    );
  }

  const max = Math.max(1, ...daily.map((d) => d.tokens));
  const total = daily.reduce((a, d) => a + d.tokens, 0);
  const spend = daily.reduce((a, d) => a + d.costUsd, 0);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium text-white">Token pace</h2>
        <p className="font-mono text-xs text-[var(--tokens)]">
          {formatCompact(total)} tok · ${spend.toFixed(2)} · {daily.length}d
        </p>
      </div>
      <div className="flex h-24 items-end gap-px">
        {daily.map((d) => {
          const h = Math.max(2, Math.round((d.tokens / max) * 100));
          return (
            <div
              key={d.date}
              title={`${d.date}: ${formatCompact(d.tokens)} · $${d.costUsd.toFixed(2)}`}
              className="min-w-0 flex-1 bg-[var(--tokens)]/80 transition hover:bg-[var(--tokens)]"
              style={{ height: `${h}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}
