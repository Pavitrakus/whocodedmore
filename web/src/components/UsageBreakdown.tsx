import { iconForSource } from "@/components/ToolLogos";
import { formatLiters } from "@/lib/site";
import { formatCompact } from "@/lib/types";

export type AiSource = {
  source: string;
  tokens: number;
  costUsd: number;
  waterLiters: number;
  sessions: number;
  basis: string;
  models?: { model: string; tokens: number; costUsd: number }[];
  note?: string;
};

const BASIS_COPY: Record<string, string> = {
  "logged-cost": "cost logged by the agent",
  "list-price": "priced from published model rates",
  mixed: "part logged, part estimated",
  subscription: "subscription tool — tokens not in local ledger",
  none: "no usage recorded",
};

export function UsageBreakdown({
  sources,
  totalTokens,
  totalSpend,
  totalWater,
  scanFiles,
  scanSkipped,
  integrity,
}: {
  sources: AiSource[];
  totalTokens: number;
  totalSpend: number;
  totalWater: number;
  scanFiles: number;
  scanSkipped: number;
  integrity?: string | null;
}) {
  const max = Math.max(1, ...sources.map((s) => s.tokens));
  const active = sources.filter((s) => s.tokens > 0 || s.costUsd > 0);
  const subscriptions = sources.filter(
    (s) => s.basis === "subscription" || (s.note && s.tokens === 0)
  );

  return (
    <section className="min-w-0 overflow-hidden border border-[var(--line)] bg-[#050505]">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line)] px-4 py-3.5 md:px-5">
        <div className="min-w-0">
          <h2 className="text-[13px] text-white">Usage breakdown</h2>
          <p className="mt-0.5 text-[11px] text-[var(--muted)]">
            Local agent logs · model-aware pricing · water at 0.01 ml/tok
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 font-mono text-[11px] sm:gap-4">
          <span className="text-[var(--fire)]">
            {totalTokens > 0 ? formatCompact(totalTokens) : "—"} tok
          </span>
          <span className="text-[var(--fire)]">
            {totalSpend > 0 ? `$${totalSpend.toFixed(2)}` : "—"}
          </span>
          <span className="text-[var(--water)]">{formatLiters(totalWater)}</span>
        </div>
      </header>

      {active.length === 0 && subscriptions.length === 0 ? (
        <div className="px-4 py-6 text-[12px] text-[var(--muted)] md:px-5">
          No agent logs found yet. Run{" "}
          <code className="font-mono text-white/80">npx whocodedmore@latest</code>{" "}
          after using Claude Code, Codex, Gemini, Cursor, Copilot and friends —
          the per-agent split shows up here.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {[...active, ...subscriptions.filter((s) => !active.includes(s))].map(
            (s) => {
              const Icon = iconForSource(s.source);
              const share =
                s.tokens > 0 ? Math.round((s.tokens / max) * 100) : 0;
              return (
                <li key={s.source} className="min-w-0 px-4 py-4 md:px-5">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="mt-0.5 text-white/80">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="truncate text-[13px] text-white">
                            {s.source}
                          </span>
                          <span className="text-[11px] text-[var(--muted)]">
                            {s.sessions} sessions
                          </span>
                        </div>
                        {s.note ? (
                          <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                            {s.note}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-0.5 font-mono text-[12px] sm:flex-row sm:items-center sm:gap-4">
                      <span className="text-[var(--fire)]">
                        {s.tokens > 0 ? formatCompact(s.tokens) : "—"}
                      </span>
                      <span className="text-[var(--fire)]">
                        {s.costUsd > 0 ? `$${s.costUsd.toFixed(2)}` : "—"}
                      </span>
                      <span className="text-[var(--water)]">
                        {s.waterLiters > 0
                          ? formatLiters(s.waterLiters)
                          : "—"}
                      </span>
                    </div>
                  </div>
                  {share > 0 ? (
                    <div className="mt-2.5 h-1 w-full bg-[#111]">
                      <div
                        className="h-full bg-[var(--fire)]"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  ) : null}
                  <p className="mt-1.5 text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                    {BASIS_COPY[s.basis] || s.basis}
                  </p>
                  {s.models && s.models.length > 0 ? (
                    <ul className="mt-2 space-y-1 border-t border-[var(--line)] pt-2">
                      {s.models.slice(0, 5).map((m) => (
                        <li
                          key={m.model}
                          className="flex justify-between gap-3 font-mono text-[11px] text-[var(--muted)]"
                        >
                          <span className="truncate text-white/70">
                            {m.model}
                          </span>
                          <span className="shrink-0">
                            {formatCompact(m.tokens)} · ${m.costUsd.toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            }
          )}
        </ul>
      )}

      <footer className="grid gap-2 border-t border-[var(--line)] px-4 py-3.5 text-[11px] text-[var(--muted)] sm:grid-cols-3 md:px-5">
        <span>
          <span className="text-[var(--mint)]">{formatCompact(scanFiles)}</span>{" "}
          git files counted
        </span>
        <span>
          <span className="text-white/70">{formatCompact(scanSkipped)}</span>{" "}
          skipped vendor / generated
        </span>
        <span className="truncate">
          scan {integrity ? integrity.slice(0, 12) : "—"}
        </span>
      </footer>
    </section>
  );
}
