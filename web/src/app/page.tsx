import Link from "next/link";
import { redirect } from "next/navigation";
import { CopyCommand } from "@/components/CopyCommand";
import { LandingStage } from "@/components/LandingStage";
import { LiveLines } from "@/components/LiveLines";
import { LiveWaterFun } from "@/components/LiveWaterFun";
import { Mark } from "@/components/Mark";
import { GitHubStarButton } from "@/components/GitHubStarButton";
import { ToolMarquee } from "@/components/ToolMarquee";
import { createClient } from "@/lib/supabase/server";
import { getLeaderboard, getBoardImpact } from "@/lib/leaderboard";
import { formatCompact, formatLines } from "@/lib/types";
import { formatLiters, litersFromTokens } from "@/lib/site";
import {
  glassesFromLiters,
  humanDaysFromLiters,
  niceNum,
} from "@/lib/water-quips";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/app");

  let totalLines = 0;
  let totalDevs = 0;
  let totalTokens = 0;
  let totalSpend = 0;
  let totalWater = 0;
  try {
    const [board, impact] = await Promise.all([
      getLeaderboard(),
      getBoardImpact(),
    ]);
    totalLines = board.totalLines;
    totalDevs = board.totalDevs;
    totalTokens = impact.totalTokens;
    totalSpend = impact.totalSpend;
    totalWater = impact.totalWater;
  } catch {
    /* empty */
  }

  const water = totalWater > 0 ? totalWater : litersFromTokens(totalTokens);
  const glasses = glassesFromLiters(water);
  const humanDays = humanDaysFromLiters(water);

  return (
    <main className="relative flex min-h-[calc(100dvh-3rem)] w-full min-w-0 flex-1 flex-col overflow-x-hidden sm:min-h-[calc(100dvh-3.5rem)]">
      <LandingStage />

      <div className="relative z-10 mx-auto grid w-full min-w-0 max-w-6xl flex-1 items-center gap-8 px-4 py-8 sm:gap-10 sm:px-5 sm:py-12 md:grid-cols-2 md:gap-14 md:px-8 md:py-16">
        <div className="rise min-w-0">
          <div className="mb-5 flex items-center gap-2.5 sm:mb-6">
            <Mark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <span className="text-[15px] font-medium tracking-tight text-white">
              whocodedmore
            </span>
          </div>

          <h1 className="max-w-lg text-[clamp(2.1rem,8vw,3.6rem)] font-medium leading-[1.08] tracking-tight text-white">
            Who coded{" "}
            <span className="text-[var(--mint)]">more?</span>
          </h1>
          <p className="mt-4 max-w-md text-pretty text-[15px] leading-relaxed text-[var(--muted)]">
            One command. Real lines, tokens, and water. Climb with friends and
            watch the board flex in public.
          </p>

          {water > 0 ? (
            <p className="mt-4 max-w-md text-[13px] leading-relaxed text-[var(--water)]">
              Right now the board has burned about{" "}
              <span className="font-mono text-white">{niceNum(glasses)}</span>{" "}
              glasses of water
              {humanDays >= 1 ? (
                <>
                  {" "}
                  · ~{niceNum(humanDays)} days of drinking water for one human
                </>
              ) : null}
              .
            </p>
          ) : null}

          <div className="mt-7 max-w-md sm:mt-8">
            <p className="mb-2 text-[12px] text-[var(--muted)]">Run one command</p>
            <CopyCommand />
          </div>

          <div className="mt-7 flex w-full max-w-md flex-col gap-2.5 sm:mt-8 sm:flex-row sm:items-stretch">
            <Link href="/login" className="btn-white w-full sm:flex-1">
              Get started →
            </Link>
            <GitHubStarButton />
          </div>

          <div className="mt-8 w-full min-w-0 max-w-md">
            <ToolMarquee />
          </div>

          <p className="mt-6 max-w-sm text-[12px] leading-relaxed text-[var(--muted)]">
            Only totals leave your machine. Never your code, paths, or file
            names.
          </p>
        </div>

        <div className="rise-delay panel relative min-w-0 overflow-hidden p-4 sm:p-5 md:p-7">
          <div className="mb-4 flex items-center justify-between gap-2 sm:mb-5">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              worldwide
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--mint)]">
              <span className="live-tick h-1.5 w-1.5 shrink-0 bg-[var(--mint)]" />
              live
            </span>
          </div>

          <LiveLines target={totalLines} />

          <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-[var(--line)] pt-5 sm:mt-8 sm:gap-x-4 sm:gap-y-5 sm:pt-6">
            <HeroStat
              label="Developers"
              value={formatLines(totalDevs)}
              tone="code"
            />
            <HeroStat
              label="AI tokens"
              value={totalTokens > 0 ? formatCompact(totalTokens) : "-"}
              tone="tokens"
            />
            <HeroStat
              label="Spend"
              value={totalSpend > 0 ? `$${formatCompact(totalSpend)}` : "-"}
              tone="tokens"
            />
            <HeroStat
              label="Water"
              value={formatLiters(water)}
              tone="water"
            />
          </div>

          <div className="mt-4 sm:mt-5">
            <LiveWaterFun initialWater={water} />
          </div>

          <div className="mt-4 overflow-x-auto border border-[var(--line)] bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-[var(--muted)] sm:mt-5">
            <span className="text-[var(--mint)]">$</span> npx whocodedmore@latest
            <br />
            <span className="text-white/70">→ count · sync · climb</span>
          </div>
        </div>
      </div>
    </main>
  );
}

function HeroStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "code" | "tokens" | "water";
}) {
  const color =
    tone === "water"
      ? "text-[var(--water)]"
      : tone === "tokens"
        ? "text-[var(--tokens)]"
        : "text-[var(--mint)]";
  const dot =
    tone === "water"
      ? "bg-[var(--water)]"
      : tone === "tokens"
        ? "bg-[var(--tokens)]"
        : "bg-[var(--mint)]";
  return (
    <div className="min-w-0 overflow-hidden">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
        <span className={`h-1 w-1 shrink-0 ${dot}`} />
        {label}
      </div>
      <div className={`mt-1 truncate font-mono text-lg sm:text-xl ${color}`}>
        {value}
      </div>
    </div>
  );
}
