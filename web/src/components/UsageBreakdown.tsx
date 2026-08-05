import { iconForSource } from "@/components/ToolLogos";
import { formatLiters } from "@/lib/site";
import { formatCompact, formatLines } from "@/lib/types";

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
  subscription: "subscription tool (tokens not in local ledger)",
  none: "no usage recorded",
};

function empty(n: number, fmt: (n: number) => string) {
  return n > 0 ? fmt(n) : "-";
}

function shortModel(name: string) {
  // Keep readable model ids without dumping full provider URLs.
  return name
    .replace(/^openai\//i, "")
    .replace(/^anthropic\//i, "")
    .replace(/^google\//i, "")
    .replace(/^models\//i, "");
}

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

  // Aggregate real model rows across tools (what friends' boards surface).
  const byModel = new Map<string, { tokens: number; costUsd: number; tools: Set<string> }>();
  for (const s of sources) {
    for (const m of s.models || []) {
      if (!m.model || (m.tokens <= 0 && m.costUsd <= 0)) continue;
      const prev = byModel.get(m.model) || {
        tokens: 0,
        costUsd: 0,
        tools: new Set<string>(),
      };
      prev.tokens += m.tokens;
      prev.costUsd += m.costUsd;
      prev.tools.add(s.source);
      byModel.set(m.model, prev);
    }
  }
  const modelRows = [...byModel.entries()]
    .map(([model, v]) => ({
      model,
      tokens: v.tokens,
      costUsd: Math.round(v.costUsd * 100) / 100,
      tools: [...v.tools],
    }))
    .sort((a, b) => b.tokens - a.tokens)
    .slice(0, 16);
  const modelMax = Math.max(1, ...modelRows.map((m) => m.tokens));

  return (
    <section className="min-w-0 overflow-hidden border border-[var(--line)] bg-[#050505]">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line)] px-3 py-3.5 sm:px-4 md:px-5">
        <div className="min-w-0">
          <h2 className="text-[13px] text-white">Usage breakdown</h2>
          <p className="mt-0.5 text-[11px] text-[var(--muted)]">
            Real tokens by tool and model. Water at 0.01 ml/tok.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] sm:gap-4">
          <span className="text-[var(--tokens)]">
            {empty(totalTokens, formatCompact)} tok
          </span>
          <span className="text-[var(--tokens)]">
            {totalSpend > 0 ? `$${totalSpend.toFixed(2)}` : "-"}
          </span>
          <span className="text-[var(--water)]">{formatLiters(totalWater)}</span>
        </div>
      </header>

      {active.length === 0 && subscriptions.length === 0 ? (
        <div className="px-3 py-6 text-[12px] leading-relaxed text-[var(--muted)] sm:px-4 md:px-5">
          No agent logs found yet. Run{" "}
          <code className="font-mono text-white/80">npx whocodedmore@latest</code>{" "}
          after using Claude Code, Codex, Gemini, Cursor, Copilot and friends.
          The per-agent and per-model split shows up here.
        </div>
      ) : (
        <>
          <ul className="grid gap-0 sm:grid-cols-2 lg:grid-cols-3">
            {[...active, ...subscriptions.filter((s) => !active.includes(s))].map(
              (s) => {
                const Icon = iconForSource(s.source);
                const share =
                  s.tokens > 0 ? Math.round((s.tokens / max) * 100) : 0;
                return (
                  <li
                    key={s.source}
                    className="min-w-0 border-b border-[var(--line)] px-3 py-4 sm:border-r sm:px-4 md:px-5 [&:nth-child(2n)]:sm:border-r-0 lg:[&:nth-child(2n)]:border-r lg:[&:nth-child(3n)]:border-r-0"
                  >
                    <div className="flex min-w-0 items-start justify-between gap-2 sm:gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="mt-0.5 shrink-0 text-white/80">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="truncate text-[13px] text-white">
                              {s.source}
                            </span>
                            <span className="text-[11px] text-[var(--muted)]">
                              {s.sessions} session{s.sessions === 1 ? "" : "s"}
                            </span>
                          </div>
                          {s.note ? (
                            <p className="mt-0.5 text-[11px] leading-snug text-[var(--muted)]">
                              {s.note}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-0.5 font-mono text-[11px] sm:text-[12px]">
                        <span className="text-[var(--tokens)]">
                          {s.tokens > 0 ? formatLines(s.tokens) : "-"}
                        </span>
                        <span className="text-[var(--tokens)]">
                          {s.costUsd > 0 ? `$${s.costUsd.toFixed(2)}` : "-"}
                        </span>
                        <span className="text-[var(--water)]">
                          {s.waterLiters > 0
                            ? formatLiters(s.waterLiters)
                            : "-"}
                        </span>
                      </div>
                    </div>
                    {share > 0 ? (
                      <div className="mt-2.5 h-1 w-full bg-[#111]">
                        <div
                          className="h-full bg-[var(--tokens)]"
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    ) : null}
                    <p className="mt-1.5 text-[10px] uppercase tracking-[0.1em] text-[var(--muted)]">
                      {BASIS_COPY[s.basis] || s.basis}
                    </p>
                    {s.models && s.models.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 border-t border-[var(--line)] pt-2">
                        {s.models.slice(0, 4).map((m) => (
                          <li
                            key={m.model}
                            className="flex min-w-0 items-baseline justify-between gap-2 font-mono text-[11px]"
                          >
                            <span
                              className="min-w-0 truncate text-white/75"
                              title={m.model}
                            >
                              {shortModel(m.model)}
                            </span>
                            <span className="shrink-0 tabular-nums text-[var(--muted)]">
                              <span className="text-[var(--tokens)]">
                                {formatLines(m.tokens)}
                              </span>
                              {m.costUsd > 0
                                ? ` · $${m.costUsd.toFixed(2)}`
                                : ""}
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

          {modelRows.length > 0 ? (
            <div className="border-t border-[var(--line)] px-3 py-4 sm:px-4 md:px-5">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-[12px] font-medium text-white">
                  By model
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  {modelRows.length} models
                </p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {modelRows.map((m) => {
                  const share = Math.round((m.tokens / modelMax) * 100);
                  return (
                    <li key={m.model} className="min-w-0">
                      <div className="flex min-w-0 items-baseline justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className="truncate font-mono text-[12px] text-white"
                            title={m.model}
                          >
                            {shortModel(m.model)}
                          </p>
                          <p className="truncate text-[10px] text-[var(--muted)]">
                            {m.tools.join(" · ")}
                          </p>
                        </div>
                        <div className="shrink-0 text-right font-mono text-[11px]">
                          <div className="tabular-nums text-[var(--tokens)]">
                            {formatLines(m.tokens)}
                          </div>
                          <div className="text-[var(--muted)]">
                            {m.costUsd > 0 ? `$${m.costUsd.toFixed(2)}` : "-"}
                          </div>
                        </div>
                      </div>
                      <div className="mt-1.5 h-0.5 w-full bg-[#111]">
                        <div
                          className="h-full bg-[var(--tokens)]/80"
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </>
      )}

      <footer className="grid gap-2 border-t border-[var(--line)] px-3 py-3.5 text-[11px] text-[var(--muted)] sm:grid-cols-3 sm:px-4 md:px-5">
        <span>
          <span className="text-[var(--mint)]">{formatCompact(scanFiles)}</span>{" "}
          git files counted
        </span>
        <span>
          <span className="text-white/70">{formatCompact(scanSkipped)}</span>{" "}
          skipped vendor / generated
        </span>
        <span className="truncate">
          scan {integrity ? integrity.slice(0, 12) : "-"}
        </span>
      </footer>
    </section>
  );
}
