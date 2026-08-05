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

export function LeaderboardTable({
  entries,
  activeLang,
}: {
  entries: LeaderboardEntry[];
  activeLang?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = activeLang || searchParams.get("lang") || "";

  function setLang(lang: string) {
    const params = new URLSearchParams();
    if (lang && lang !== "All") params.set("lang", lang);
    const q = params.toString();
    router.push(q ? `/app?${q}` : "/app");
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {LANGS.map((lang) => {
          const active =
            (lang === "All" && !current) ||
            lang.toLowerCase() === current.toLowerCase();
          return (
            <button
              key={lang}
              type="button"
              onClick={() => setLang(lang === "All" ? "" : lang)}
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
            {entries.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-16 text-center text-[var(--muted)]"
                >
                  No developers yet. Be the first — run{" "}
                  <span className="font-mono text-white">
                    npx whocodedmore@latest
                  </span>
                </td>
              </tr>
            ) : (
              entries.map((e) => {
                const tokens = Number(e.ai_tokens) || 0;
                const spend = Number(e.ai_estimated_cost) || 0;
                const water =
                  Number(e.water_liters) > 0
                    ? Number(e.water_liters)
                    : litersFromTokens(tokens);
                return (
                  <tr
                    key={e.id}
                    className="border-b border-white/5 transition hover:bg-white/[0.03]"
                  >
                    <td className="px-3 py-3 font-mono text-[var(--mint)] md:px-4">
                      {e.rank}
                    </td>
                    <td className="px-3 py-3 md:px-4">
                      <Link
                        href={`/u/${e.handle}`}
                        className="flex min-w-0 items-center gap-2.5 hover:text-[var(--mint)] md:gap-3"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            e.avatar_url ||
                            `https://avatars.githubusercontent.com/${e.handle}`
                          }
                          alt=""
                          className="h-7 w-7 shrink-0 border border-[var(--line)] bg-[#111] object-cover"
                        />
                        <span className="truncate font-medium">
                          @{e.handle}
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums md:px-4">
                      {formatLines(e.total_lines)}
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-[var(--fire)] sm:table-cell">
                      {tokens > 0 ? formatCompact(tokens) : "—"}
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-[var(--fire)] md:table-cell">
                      {spend > 0 ? `$${spend.toFixed(0)}` : "—"}
                    </td>
                    <td className="hidden px-4 py-3 font-mono text-[var(--water)] md:table-cell">
                      {water > 0 ? formatLiters(water) : "—"}
                    </td>
                    <td className="hidden px-4 py-3 text-[var(--muted)] lg:table-cell">
                      {e.top_language || "—"}
                    </td>
                    <td className="hidden px-4 py-3 text-[var(--muted)] xl:table-cell">
                      {relativeTime(e.last_synced_at)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
