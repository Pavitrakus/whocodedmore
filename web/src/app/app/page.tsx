import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LeaderboardTable } from "@/components/LeaderboardTable";
import { BoardImpactStrip } from "@/components/BoardImpactStrip";
import { ResizableProfileRail } from "@/components/ResizableProfileRail";
import { GitHubStarButton } from "@/components/GitHubStarButton";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getBoardImpact, getLeaderboard, getRank } from "@/lib/leaderboard";
import { formatCompact, formatLines, relativeTime } from "@/lib/types";
import { ensureProfile } from "@/lib/profile";
import { InstantLink } from "@/components/InstantLink";
import { CopyCommand } from "@/components/CopyCommand";
import { formatLiters, litersFromTokens } from "@/lib/site";
import { waterQuip } from "@/lib/water-quips";
import { Avatar } from "@/components/Avatar";
import { GitHubLink } from "@/components/GitHubLink";

export const dynamic = "force-dynamic";
export const metadata = { title: "Board" };

export default async function AppBoardPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string; period?: string; sort?: string }>;
}) {
  const { lang, period: periodRaw, sort: sortRaw } = await searchParams;
  const period =
    periodRaw === "today" || periodRaw === "7d" || periodRaw === "30d"
      ? periodRaw
      : "all";
  const sort =
    sortRaw === "tokens" || sortRaw === "cost" || sortRaw === "water"
      ? sortRaw
      : "lines";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await ensureProfile(user);
  // Ban check already in /app/layout — keep page lean
  if (!profile.onboarded_at) redirect("/app/onboarding");

  const admin = createAdminClient();
  const [rank, board, impact, followingRes, followerRes] = await Promise.all([
    getRank(profile.id, profile.total_lines || 0),
    getLeaderboard(lang, period, sort),
    getBoardImpact(),
    admin
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", user.id),
    admin
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("following_id", user.id),
  ]);

  const { entries, totalDevs, totalLines } = board;
  const followingCount = followingRes.count;
  const followerCount = followerRes.count;
  const myWater =
    Number(profile.water_liters) > 0
      ? Number(profile.water_liters)
      : litersFromTokens(Number(profile.ai_tokens) || 0);

  const gh = profile.github_login || profile.handle;
  const profileCard = (
    <>
      <div className="flex items-center gap-3">
        <Avatar
          src={profile.avatar_url}
          handle={gh}
          size={56}
          className="h-14 w-14"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <div className="truncate text-[15px] font-medium text-white">
              @{profile.handle}
            </div>
            <GitHubLink login={gh} />
          </div>
          <div className="font-mono text-[13px] text-[var(--mint)]">#{rank}</div>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <Stat
          label="Total lines"
          value={formatCompact(profile.total_lines || 0)}
          sub={
            profile.last_synced_at
              ? `synced ${relativeTime(profile.last_synced_at)}`
              : "not synced yet"
          }
          tone="code"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <Stat
            label="Streak"
            value={`${profile.streak_current || 0}d`}
            sub={`best ${profile.streak_best || 0}d`}
          />
          <Stat
            label="Top lang"
            value={profile.top_language || "-"}
            sub="from last sync"
          />
          <Stat
            label="Water"
            value={formatLiters(myWater)}
            sub={waterQuip(myWater, profile.handle)?.short || "0.01 ml/tok"}
            tone="water"
          />
          <Stat
            label="Followers"
            value={formatLines(followerCount || 0)}
            sub={`${followingCount || 0} following`}
          />
          <Stat
            label="AI tokens"
            value={
              profile.ai_tokens > 0
                ? formatCompact(Number(profile.ai_tokens))
                : "-"
            }
            sub="agent logs"
            tone="tokens"
          />
          <Stat
            label="Est. spend"
            value={
              Number(profile.ai_estimated_cost) > 0
                ? `$${Number(profile.ai_estimated_cost).toFixed(0)}`
                : "-"
            }
            sub="approx"
            tone="tokens"
          />
        </div>
      </div>

      <div className="mt-6">
        <p className="mb-2 text-[11px] text-[var(--muted)]">Refresh your rank</p>
        <CopyCommand />
      </div>

      <div className="mt-6 space-y-2">
        <InstantLink
          href="/app/account"
          className="btn-outline flex w-full !h-9 !text-[12px]"
        >
          Account
        </InstantLink>
        <InstantLink
          href="/app/friends?tab=messages"
          className="btn-outline flex w-full !h-9 !text-[12px]"
        >
          Messages
        </InstantLink>
        <GitHubStarButton compact className="inline-flex h-9 w-full items-center justify-center gap-1.5 border border-[var(--line)] text-[12px] text-[var(--muted)] transition hover:border-[#444] hover:text-white" />
      </div>

      <p className="mt-6 hidden text-[11px] text-[var(--muted)] lg:block">
        Drag the right edge to resize this panel
      </p>
    </>
  );

  return (
    <main className="flex w-full min-w-0 flex-1 flex-col overflow-x-hidden lg:flex-row">
      <ResizableProfileRail>{profileCard}</ResizableProfileRail>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden p-3 sm:p-5 lg:py-8 lg:pl-8 lg:pr-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-medium text-white">Leaderboard</h1>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--mint)]">
                <span className="live-tick h-1.5 w-1.5 bg-[var(--mint)]" />
                live
              </span>
            </div>
            <p className="mt-1 text-[12px] text-[var(--muted)]">
              Lines ranked · tokens and spend when you sync them
            </p>
          </div>
        </div>

        <BoardImpactStrip
          totalDevs={totalDevs}
          totalLines={totalLines}
          totalTokens={impact.totalTokens}
          totalSpend={impact.totalSpend}
          totalWater={impact.totalWater}
        />

        <Suspense
          fallback={
            <div className="h-80 animate-pulse border border-[var(--line)] bg-[#050505]" />
          }
        >
          <LeaderboardTable
            entries={entries}
            activeLang={lang}
            period={period}
            sort={sort}
          />
        </Suspense>
      </section>
    </main>
  );
}

function Stat({
  label,
  value,
  sub,
  tone = "code",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "code" | "tokens" | "water";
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
    <div className="min-w-0 overflow-hidden border border-[var(--line)] bg-[#050505] p-3">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
        <span className={`h-1.5 w-1.5 shrink-0 ${dot}`} />
        {label}
      </div>
      <div className={`mt-1 truncate font-mono text-lg ${color}`}>{value}</div>
      {sub ? (
        <div className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
          {sub}
        </div>
      ) : null}
    </div>
  );
}
