"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  formatCompact,
  formatLines,
  relativeTime,
  type LeaderboardEntry,
} from "@/lib/types";
import { formatLiters, litersFromTokens } from "@/lib/site";

const LANGS = [
  "All",
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
];

const PERIODS = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "all", label: "All time" },
] as const;

const SORTS = [
  { id: "lines", label: "Lines" },
  { id: "tokens", label: "Tokens" },
  { id: "cost", label: "$" },
  { id: "water", label: "Water" },
] as const;

export function LeaderboardTable({
  entries,
  activeLang,
  period = "all",
  sort = "lines",
}: {
  entries: LeaderboardEntry[];
  activeLang?: string;
  period?: string;
  sort?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = activeLang || searchParams.get("lang") || "";
  const currentPeriod = period || searchParams.get("period") || "all";
  const currentSort = sort || searchParams.get("sort") || "lines";

  function push(next: { lang?: string; period?: string; sort?: string }) {
    const params = new URLSearchParams();
    const lang = next.lang !== undefined ? next.lang : current;
    const p = next.period !== undefined ? next.period : currentPeriod;
    const s = next.sort !== undefined ? next.sort : currentSort;
    if (lang && lang !== "All") params.set("lang", lang);
    if (p && p !== "all") params.set("period", p);
    if (s && s !== "lines") params.set("sort", s);
    const q = params.toString();
    router.push(q ? `/app?${q}` : "/app");
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {PERIODS.map((p) => {
          const active = currentPeriod === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => push({ period: p.id })}
              className={
                active
                  ? "border border-white bg-white px-3 py-1.5 text-xs text-black"
                  : "border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--muted)] transition hover:border-[#444] hover:text-white"
              }
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] uppercase tracking-wider text-[var(--muted)]">
          Rank by
        </span>
        {SORTS.map((s) => {
          const active = currentSort === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => push({ sort: s.id })}
              className={
                active
                  ? "border border-[var(--tokens)] bg-[var(--tokens-dim)] px-3 py-1.5 text-xs text-[var(--tokens)]"
                  : "border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--muted)] transition hover:border-[#444] hover:text-white"
              }
            >
              {s.label}
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {LANGS.map((lang) => {
          const active =
            (lang === "All" && !current) ||
            lang.toLowerCase() === current.toLowerCase();
          return (
            <button
              key={lang}
              type="button"
              onClick={() => push({ lang: lang === "All" ? "" : lang })}
              className={
                active
                  ? "border border-white bg-white px-3 py-1.5 text-xs text-black"
                  : "border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--muted)] transition hover:border-[#444] hover:text-white"
              }
            >
              {lang}
            </button>
          );
        })}
      </div>

      {currentPeriod !== "all" && currentSort !== "lines" && entries.length === 0 ? (
        <p className="mb-4 text-sm text-[var(--muted)]">
          No dated token rows for this window yet. Re-run{" "}
          <code className="text-[var(--tokens)]">npx whocodedmore@latest</code>{" "}
          after the Cursor/Claude upgrade so daily usage syncs.
        </p>
      ) : null}

      <div className="min-h-0 flex-1 overflow-auto border border-[var(--line)] bg-[#050505]">
        <table className="w-full min-w-[640px] text-left text-sm md:min-w-0">
          <thead className="sticky top-0 z-10 bg-[#050505]">
            <tr className="border-b border-[var(--line)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
              <th className="px-3 py-3 font-medium md:px-4">#</th>
              <th className="px-3 py-3 font-medium md:px-4">Developer</th>
              <th className="px-3 py-3 font-medium md:px-4">Lines</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">
                Tokens
              </th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">$</th>
              <th className="hidden px-4 py-3 font-medium md:table-cell">
                Water
              </th>
              <th className="hidden px-4 py-3 font-medium lg:table-cell">
                Top lang
              </th>
              <th className="hidden px-4 py-3 font-medium xl:table-cell">
                Synced
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => {
              const tokens = Number(e.ai_tokens) || 0;
              const cost = Number(e.ai_estimated_cost) || 0;
              const water =
                Number(e.water_liters) > 0
                  ? Number(e.water_liters)
                  : litersFromTokens(tokens);
              return (
                <tr
                  key={e.id}
                  className="border-b border-[var(--line)] transition hover:bg-white/[0.03]"
                >
                  <td className="px-3 py-3 font-mono text-[var(--muted)] md:px-4">
                    {e.rank}
                  </td>
                  <td className="px-3 py-3 md:px-4">
                    <Link
                      href={`/u/${e.handle}`}
                      className="font-medium text-white hover:text-[var(--mint)]"
                    >
                      @{e.handle}
                    </Link>
                  </td>
                  <td className="px-3 py-3 font-mono text-[var(--mint)] md:px-4">
                    {formatLines(e.total_lines)}
                  </td>
                  <td className="hidden px-4 py-3 font-mono text-[var(--tokens)] sm:table-cell">
                    {tokens > 0 ? formatCompact(tokens) : "-"}
                  </td>
                  <td className="hidden px-4 py-3 font-mono text-[var(--tokens)] md:table-cell">
                    {cost > 0 ? `$${cost.toFixed(2)}` : "-"}
                  </td>
                  <td className="hidden px-4 py-3 font-mono text-[var(--water)] md:table-cell">
                    {water > 0 ? formatLiters(water) : "-"}
                  </td>
                  <td className="hidden px-4 py-3 text-[var(--muted)] lg:table-cell">
                    {e.top_language || "-"}
                  </td>
                  <td className="hidden px-4 py-3 text-[var(--muted)] xl:table-cell">
                    {e.last_synced_at
                      ? relativeTime(e.last_synced_at)
                      : "-"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
