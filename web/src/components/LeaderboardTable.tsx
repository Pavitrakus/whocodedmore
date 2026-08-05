"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { GitHubLink } from "@/components/GitHubLink";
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
  { id: "7d", label: "7d" },
  { id: "30d", label: "30d" },
  { id: "all", label: "All" },
] as const;

const PERIODS_FULL = [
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

function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0">
      {children}
    </div>
  );
}

function chipClass(active: boolean, accent?: "tokens" | "plain") {
  if (active) {
    if (accent === "tokens") {
      return "shrink-0 border border-[var(--tokens)] bg-[var(--tokens-dim)] px-2.5 py-1.5 text-[11px] text-[var(--tokens)] sm:px-3 sm:text-xs";
    }
    return "shrink-0 border border-white bg-white px-2.5 py-1.5 text-[11px] text-black sm:px-3 sm:text-xs";
  }
  return "shrink-0 border border-[var(--line)] px-2.5 py-1.5 text-[11px] text-[var(--muted)] transition hover:border-[#444] hover:text-white sm:px-3 sm:text-xs";
}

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
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="mb-2.5 sm:mb-3">
        <ChipRow>
          {PERIODS.map((p, i) => {
            const active = currentPeriod === p.id;
            const full = PERIODS_FULL[i];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => push({ period: p.id })}
                className={chipClass(active)}
                title={full.label}
              >
                <span className="sm:hidden">{p.label}</span>
                <span className="hidden sm:inline">{full.label}</span>
              </button>
            );
          })}
        </ChipRow>
      </div>

      <div className="mb-2.5 flex min-w-0 items-center gap-2 sm:mb-3">
        <span className="hidden shrink-0 text-[11px] uppercase tracking-wider text-[var(--muted)] sm:inline">
          Rank by
        </span>
        <ChipRow>
          {SORTS.map((s) => {
            const active = currentSort === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => push({ sort: s.id })}
                className={chipClass(active, "tokens")}
              >
                {s.label}
              </button>
            );
          })}
        </ChipRow>
      </div>

      <div className="mb-3 sm:mb-4">
        <ChipRow>
          {LANGS.map((lang) => {
            const active =
              (lang === "All" && !current) ||
              lang.toLowerCase() === current.toLowerCase();
            return (
              <button
                key={lang}
                type="button"
                onClick={() => push({ lang: lang === "All" ? "" : lang })}
                className={chipClass(active)}
              >
                {lang === "TypeScript" ? (
                  <>
                    <span className="sm:hidden">TS</span>
                    <span className="hidden sm:inline">TypeScript</span>
                  </>
                ) : lang === "JavaScript" ? (
                  <>
                    <span className="sm:hidden">JS</span>
                    <span className="hidden sm:inline">JavaScript</span>
                  </>
                ) : (
                  lang
                )}
              </button>
            );
          })}
        </ChipRow>
      </div>

      {currentPeriod !== "all" &&
      currentSort !== "lines" &&
      entries.length === 0 ? (
        <p className="mb-4 text-sm leading-relaxed text-[var(--muted)]">
          No dated token rows for this window yet. Re-run{" "}
          <code className="break-all text-[var(--tokens)]">
            npx whocodedmore@latest
          </code>{" "}
          so daily usage syncs.
        </p>
      ) : null}

      {/* Mobile cards */}
      <div className="space-y-2 sm:hidden">
        {entries.map((e) => {
          const tokens = Number(e.ai_tokens) || 0;
          const cost = Number(e.ai_estimated_cost) || 0;
          const water =
            Number(e.water_liters) > 0
              ? Number(e.water_liters)
              : litersFromTokens(tokens);
          const gh = e.github_login || e.handle;
          return (
            <div
              key={e.id}
              className="flex gap-3 border border-[var(--line)] bg-[#050505] p-3"
            >
              <div className="pt-0.5 font-mono text-[12px] text-[var(--muted)]">
                {e.rank}
              </div>
              <Avatar src={e.avatar_url} handle={gh} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/u/${e.handle}`}
                    className="truncate text-[13px] font-medium text-white"
                  >
                    @{e.handle}
                  </Link>
                  <GitHubLink login={gh} />
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[11px]">
                  <span className="text-[var(--mint)]">
                    {formatCompact(e.total_lines)} loc
                  </span>
                  <span className="text-[var(--tokens)]">
                    {tokens > 0 ? formatCompact(tokens) : "-"} tok
                  </span>
                  <span className="text-[var(--water)]">
                    {water > 0 ? formatLiters(water) : "-"}
                  </span>
                  <span className="text-[var(--muted)]">
                    {e.streak_current || 0}d streak
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden min-h-0 min-w-0 flex-1 overflow-auto border border-[var(--line)] bg-[#050505] sm:block">
        <table className="w-full min-w-0 table-auto text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[#050505]">
            <tr className="border-b border-[var(--line)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
              <th className="px-3 py-3 font-medium md:px-4">#</th>
              <th className="px-3 py-3 font-medium md:px-4">Dev</th>
              <th className="px-3 py-3 font-medium md:px-4">Lines</th>
              <th className="px-3 py-3 font-medium md:px-4">Streak</th>
              <th className="hidden px-3 py-3 font-medium md:table-cell md:px-4">
                Tokens
              </th>
              <th className="hidden px-4 py-3 font-medium lg:table-cell">$</th>
              <th className="hidden px-4 py-3 font-medium lg:table-cell">
                Water
              </th>
              <th className="hidden px-4 py-3 font-medium xl:table-cell">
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
              const gh = e.github_login || e.handle;
              return (
                <tr
                  key={e.id}
                  className="border-b border-[var(--line)] transition hover:bg-white/[0.03]"
                >
                  <td className="px-3 py-3 font-mono text-[var(--muted)] md:px-4">
                    {e.rank}
                  </td>
                  <td className="min-w-0 px-3 py-3 md:px-4">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar src={e.avatar_url} handle={gh} size={32} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/u/${e.handle}`}
                            className="truncate font-medium text-white hover:text-[var(--mint)]"
                          >
                            @{e.handle}
                          </Link>
                          <GitHubLink login={gh} />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-[var(--mint)] md:px-4">
                    {formatLines(e.total_lines)}
                  </td>
                  <td className="px-3 py-3 font-mono text-[var(--muted)] md:px-4">
                    {e.streak_current || 0}d
                  </td>
                  <td className="hidden px-3 py-3 font-mono text-[var(--tokens)] md:table-cell md:px-4">
                    {tokens > 0 ? formatCompact(tokens) : "-"}
                  </td>
                  <td className="hidden px-4 py-3 font-mono text-[var(--tokens)] lg:table-cell">
                    {cost > 0 ? `$${cost.toFixed(2)}` : "-"}
                  </td>
                  <td className="hidden px-4 py-3 font-mono text-[var(--water)] lg:table-cell">
                    {water > 0 ? formatLiters(water) : "-"}
                  </td>
                  <td className="hidden truncate px-4 py-3 text-[var(--muted)] xl:table-cell">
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
