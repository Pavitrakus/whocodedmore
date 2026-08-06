"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
import { waterQuip } from "@/lib/water-quips";
import { boardBanLabel, getActiveBan } from "@/lib/bans";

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

function FilterIcon({ open }: { open?: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className={open ? "text-white" : undefined}
    >
      <path
        d="M2 3.5h12M4 8h8M6 12.5h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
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
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filterCount =
    (currentSort !== "lines" ? 1 : 0) + (current ? 1 : 0);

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

  useEffect(() => {
    if (!filtersOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFiltersOpen(false);
    }
    function onPointer(e: MouseEvent) {
      const t = e.target as HTMLElement | null;
      if (t?.closest?.("[data-board-filters]")) return;
      setFiltersOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
    };
  }, [filtersOpen]);

  const sortLabel =
    SORTS.find((s) => s.id === currentSort)?.label || "Lines";

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      {/* Days chips + Filters */}
      <div
        className="relative mb-3 flex min-w-0 items-center gap-2 sm:mb-4"
        data-board-filters
      >
        <div className="min-w-0 flex-1">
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
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-[var(--line)] bg-[#0a0a0a] px-2.5 text-[12px] text-[var(--muted)] transition hover:border-[#444] hover:text-white sm:px-3"
          aria-label="Open filters"
          aria-expanded={filtersOpen}
        >
          <FilterIcon open={filtersOpen} />
          <span className="hidden sm:inline">Filters</span>
          {filterCount > 0 ? (
            <span className="inline-flex h-4 min-w-4 items-center justify-center bg-[var(--mint)] px-1 font-mono text-[10px] text-black">
              {filterCount}
            </span>
          ) : null}
        </button>

        {/* Desktop dropdown */}
        {filtersOpen ? (
          <div className="absolute right-0 top-[calc(100%+6px)] z-40 hidden w-[min(100%,22rem)] border border-[var(--line)] bg-[#0a0a0a] p-4 shadow-2xl sm:block">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-medium text-white">Filters</h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="text-[12px] text-[var(--muted)] hover:text-white"
              >
                Close
              </button>
            </div>
            <FilterBody
              current={current}
              currentSort={currentSort}
              push={push}
              chipClass={chipClass}
            />
          </div>
        ) : null}
      </div>

      {(currentSort !== "lines" || current) && (
        <p className="mb-2 text-[11px] text-[var(--muted)]">
          Ranked by <span className="text-white">{sortLabel}</span>
          {current ? (
            <>
              {" "}
              · <span className="text-white">{current}</span>
            </>
          ) : null}
        </p>
      )}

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

      <p className="mb-2 text-[11px] text-[var(--muted)] sm:hidden">
        Swipe sideways for tokens, water, and more
      </p>

      {/* Full board: horizontal scroll on phone, normal on desktop */}
      <div className="min-h-0 min-w-0 flex-1 overflow-auto border border-[var(--line)] bg-[#050505] overscroll-x-contain">
        <table className="w-max min-w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[#050505]">
            <tr className="border-b border-[var(--line)] text-[10px] uppercase tracking-wider text-[var(--muted)] sm:text-[11px]">
              <th className="sticky left-0 z-20 bg-[#050505] px-2.5 py-2.5 font-medium sm:static sm:px-3 sm:py-3 md:px-4">
                #
              </th>
              <th className="sticky left-8 z-20 bg-[#050505] px-2.5 py-2.5 font-medium sm:static sm:left-auto sm:px-3 sm:py-3 md:px-4">
                Dev
              </th>
              <th className="px-2.5 py-2.5 font-medium sm:px-3 sm:py-3 md:px-4">
                Lines
              </th>
              <th className="px-2.5 py-2.5 font-medium sm:px-3 sm:py-3 md:px-4">
                Streak
              </th>
              <th className="px-2.5 py-2.5 font-medium sm:px-3 sm:py-3 md:px-4">
                Tokens
              </th>
              <th className="px-2.5 py-2.5 font-medium sm:px-3 sm:py-3 md:px-4">
                $
              </th>
              <th className="px-2.5 py-2.5 font-medium sm:px-3 sm:py-3 md:px-4">
                Water
              </th>
              <th className="px-2.5 py-2.5 font-medium sm:px-3 sm:py-3 md:px-4">
                Top lang
              </th>
              <th className="px-2.5 py-2.5 font-medium sm:px-3 sm:py-3 md:px-4">
                Synced
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => {
              const ban = getActiveBan(e);
              if (ban) {
                return (
                  <tr
                    key={e.id}
                    className="border-b border-[var(--line)] bg-red-500/[0.03]"
                  >
                    <td className="sticky left-0 z-[1] bg-[#0a0505] px-2.5 py-2.5 font-mono text-[var(--muted)] sm:static sm:bg-transparent sm:px-3 sm:py-3 md:px-4">
                      —
                    </td>
                    <td className="sticky left-8 z-[1] min-w-[9.5rem] bg-[#0a0505] px-2.5 py-2.5 sm:static sm:min-w-0 sm:bg-transparent sm:px-3 sm:py-3 md:px-4">
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar src={e.avatar_url} handle={e.handle} size={28} />
                        <div className="min-w-0">
                          <span className="max-w-[7rem] truncate text-[13px] font-medium text-white/70 sm:max-w-none sm:text-sm">
                            @{e.handle}
                          </span>
                          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-red-400/90 sm:text-[11px]">
                            {boardBanLabel(ban)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td
                      colSpan={7}
                      className="px-2.5 py-2.5 text-[12px] text-red-400/80 sm:px-3 sm:py-3 md:px-4 md:text-[13px]"
                    >
                      Banned for 7 days due to suspicious activity — stats
                      hidden
                    </td>
                  </tr>
                );
              }
              const tokens = Number(e.ai_tokens) || 0;
              const cost = Number(e.ai_estimated_cost) || 0;
              const water =
                Number(e.water_liters) > 0
                  ? Number(e.water_liters)
                  : litersFromTokens(tokens);
              const gh = e.github_login || e.handle;
              const quip = waterQuip(water, e.handle);
              return (
                <tr
                  key={e.id}
                  className="border-b border-[var(--line)] transition hover:bg-white/[0.03]"
                  title={quip?.line}
                >
                  <td className="sticky left-0 z-[1] bg-[#050505] px-2.5 py-2.5 font-mono text-[var(--muted)] sm:static sm:px-3 sm:py-3 md:px-4">
                    {e.rank}
                  </td>
                  <td className="sticky left-8 z-[1] min-w-[9.5rem] bg-[#050505] px-2.5 py-2.5 sm:static sm:min-w-0 sm:px-3 sm:py-3 md:px-4">
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar src={e.avatar_url} handle={gh} size={28} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <Link
                            href={`/u/${e.handle}`}
                            className="max-w-[7rem] truncate text-[13px] font-medium text-white hover:text-[var(--mint)] sm:max-w-none sm:text-sm"
                          >
                            @{e.handle}
                          </Link>
                          <GitHubLink login={gh} />
                        </div>
                        {quip ? (
                          <p className="mt-0.5 max-w-[11rem] truncate text-[10px] text-[var(--water)]/70 sm:max-w-[14rem]">
                            {quip.short}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-[var(--mint)] sm:px-3 sm:py-3 md:px-4">
                    <span className="sm:hidden">
                      {formatCompact(e.total_lines)}
                    </span>
                    <span className="hidden sm:inline">
                      {formatLines(e.total_lines)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-[var(--muted)] sm:px-3 sm:py-3 md:px-4">
                    {e.streak_current || 0}d
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-[var(--tokens)] sm:px-3 sm:py-3 md:px-4">
                    {tokens > 0 ? formatCompact(tokens) : "-"}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-[var(--tokens)] sm:px-3 sm:py-3 md:px-4">
                    {cost > 0 ? `$${cost.toFixed(2)}` : "-"}
                  </td>
                  <td
                    className="whitespace-nowrap px-2.5 py-2.5 font-mono text-[var(--water)] sm:px-3 sm:py-3 md:px-4"
                    title={quip?.line}
                  >
                    {water > 0 ? formatLiters(water) : "-"}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-[var(--muted)] sm:px-3 sm:py-3 md:px-4">
                    {e.top_language || "-"}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2.5 text-[var(--muted)] sm:px-3 sm:py-3 md:px-4">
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

      {/* Mobile filter sheet */}
      {filtersOpen ? (
        <div className="fixed inset-0 z-50 sm:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/70"
            aria-label="Close filters"
            onClick={() => setFiltersOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto border-t border-[var(--line)] bg-[#0a0a0a] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[15px] font-medium text-white">Filters</h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="text-[13px] text-[var(--muted)] hover:text-white"
              >
                Done
              </button>
            </div>
            <FilterBody
              current={current}
              currentSort={currentSort}
              push={push}
              chipClass={chipClass}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FilterBody({
  current,
  currentSort,
  push,
  chipClass,
}: {
  current: string;
  currentSort: string;
  push: (next: { lang?: string; period?: string; sort?: string }) => void;
  chipClass: (active: boolean, accent?: "tokens" | "plain") => string;
}) {
  return (
    <>
      <section className="mb-5">
        <h3 className="mb-2 text-[11px] uppercase tracking-wider text-[var(--muted)]">
          Rank by
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => push({ sort: s.id })}
              className={chipClass(currentSort === s.id, "tokens")}
            >
              {s.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mb-1">
        <h3 className="mb-2 text-[11px] uppercase tracking-wider text-[var(--muted)]">
          Language
        </h3>
        <div className="flex flex-wrap gap-1.5">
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
                {lang}
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
