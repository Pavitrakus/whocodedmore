import Link from "next/link";
import { redirect } from "next/navigation";
import { CopyCommand } from "@/components/CopyCommand";
import { LandingStage } from "@/components/LandingStage";
import { LiveLines } from "@/components/LiveLines";
import { Mark } from "@/components/Mark";
import { GitHubStarButton } from "@/components/GitHubStarButton";
import { ToolMarquee } from "@/components/ToolMarquee";
import { createClient } from "@/lib/supabase/server";
import { getLeaderboard, getBoardImpact } from "@/lib/leaderboard";
import { formatCompact, formatLines } from "@/lib/types";
import { formatLiters, litersFromTokens } from "@/lib/site";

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

  return (
    <main className="relative flex min-h-[calc(100vh-3.5rem)] flex-1 flex-col overflow-hidden">
      <LandingStage />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 py-10 sm:gap-10 sm:px-5 sm:py-12 md:grid-cols-2 md:gap-14 md:px-8 md:py-16">
        {/* Left — classic brand composition */}
        <div className="rise">
          <div className="mb-6 flex items-center gap-2.5">
            <Mark className="h-7 w-7" />
            <span className="text-[15px] font-medium tracking-tight text-white">
              whocodedmore
            </span>
          </div>

          <h1 className="max-w-lg text-[clamp(2.4rem,5vw,3.6rem)] font-medium leading-[1.05] tracking-tight text-white">
            Who coded{" "}
            <span className="text-[var(--mint)]">more?</span>
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--muted)]">
            Run one command. Count every line you&apos;ve written. Climb with
            friends — no fake flex, just numbers.
          </p>

          <div className="mt-8 max-w-md">
            <p className="mb-2 text-[12px] text-[var(--muted)]">Run one command</p>
            <CopyCommand />
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className="btn-white">
              Get started →
            </Link>
            <Link href="/login" className="btn-outline">
              Sign in
            </Link>
            <GitHubStarButton />
          </div>

          <div className="mt-8">
            <ToolMarquee />
          </div>

          <p className="mt-6 max-w-sm text-[12px] text-[var(--muted)]">
            Only totals leave your machine. Never your code, paths, or file
            names.
          </p>
        </div>

        {/* Right — live board panel (classic) */}
        <div className="rise-delay panel relative p-5 md:p-7">
          <div className="mb-5 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
              worldwide
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--mint)]">
              <span className="live-tick h-1.5 w-1.5 bg-[var(--mint)]" />
              live
            </span>
          </div>

          <LiveLines target={totalLines} />

          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-[var(--line)] pt-6">
            <HeroStat
              label="Developers"
              value={formatLines(totalDevs)}
              tone="code"
            />
            <HeroStat
              label="AI tokens"
              value={totalTokens > 0 ? formatCompact(totalTokens) : "—"}
              tone="fire"
            />
            <HeroStat
              label="Money burned"
              value={totalSpend > 0 ? `$${formatCompact(totalSpend)}` : "—"}
              tone="fire"
            />
            <HeroStat
              label="Water used"
              value={formatLiters(water)}
              tone="water"
            />
          </div>

          <div className="mt-6 border border-[var(--line)] bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-[var(--muted)]">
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
  tone: "code" | "fire" | "water";
}) {
  const color =
    tone === "water"
      ? "text-[var(--water)]"
      : tone === "fire"
        ? "text-[var(--fire)]"
        : "text-[var(--mint)]";
  const dot =
    tone === "water"
      ? "bg-[var(--water)]"
      : tone === "fire"
        ? "bg-[var(--fire)]"
        : "bg-[var(--mint)]";
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
        <span className={`h-1 w-1 ${dot}`} />
        {label}
      </div>
      <div className={`mt-1 truncate font-mono text-xl ${color}`}>{value}</div>
    </div>
  );
}
