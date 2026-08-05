import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureProfile } from "@/lib/profile";
import { getNeighbors, getRank, getProfileDaily } from "@/lib/leaderboard";
import { LanguageBars } from "@/components/LanguageBars";
import { DangerZone } from "@/components/DangerZone";
import { GitHubStarButton } from "@/components/GitHubStarButton";
import { UsageSparkline } from "@/components/UsageSparkline";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { Avatar } from "@/components/Avatar";
import { GitHubLink } from "@/components/GitHubLink";
import { AvatarPicker } from "@/components/AvatarPicker";
import { VibePicker } from "@/components/VibePicker";
import { FlexCopy } from "@/components/FlexCopy";
import { PrivacyToggle } from "@/components/PrivacyToggle";
import {
  formatCompact,
  formatLines,
  relativeTime,
  topLanguageShare,
  type Languages,
} from "@/lib/types";
import { formatLiters, litersFromTokens } from "@/lib/site";
import { parseVibe } from "@/lib/avatars";
import { waterQuip } from "@/lib/water-quips";
import { CopyCommand } from "@/components/CopyCommand";
import { UsageBreakdown, type AiSource } from "@/components/UsageBreakdown";
import { WaterRealization } from "@/components/WaterRealization";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account" };

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const profile = await ensureProfile(user);
  if (!profile.onboarded_at) redirect("/app/onboarding");

  const admin = createAdminClient();
  const [rank, neighbors, syncsRes, daily] = await Promise.all([
    getRank(profile.id, profile.total_lines || 0),
    getNeighbors(profile.total_lines || 0, profile.id),
    admin
      .from("syncs")
      .select("id, total_lines, languages, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(12),
    getProfileDaily(profile.id),
  ]);
  const syncs = syncsRes.data;
  const share = topLanguageShare(
    (profile.languages || {}) as Languages,
    profile.top_language
  );
  const tokens = Number(profile.ai_tokens) || 0;
  const spend = Number(profile.ai_estimated_cost) || 0;
  const waterL =
    Number(profile.water_liters) > 0
      ? Number(profile.water_liters)
      : litersFromTokens(tokens);
  const aiSources = (Array.isArray(profile.ai_sources)
    ? profile.ai_sources
    : []) as AiSource[];
  const gh = profile.github_login || profile.handle;
  const meta = user.user_metadata || {};
  const githubAvatar = (meta.avatar_url as string) || null;
  const vibe = parseVibe(profile.bio);

  return (
    <main className="flex w-full min-w-0 flex-1 flex-col overflow-x-hidden px-3 py-6 sm:px-4 sm:py-8 md:px-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={profile.avatar_url} handle={gh} size={48} />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-medium text-white">
                @{profile.handle}
              </h1>
              <GitHubLink login={gh} />
            </div>
            <p className="mt-0.5 text-[13px] text-[var(--muted)]">
              Rank #{rank} · water · tokens · code
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/app" className="btn-outline shrink-0 !h-9 !text-[12px]">
            ← Board
          </Link>
          <GitHubStarButton compact />
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            l: "Lines of code",
            v: formatLines(profile.total_lines || 0),
            h: profile.top_language
              ? `${profile.top_language}${share ? ` ${share}%` : ""}`
              : "authentic project scan",
            tone: "code" as const,
          },
          {
            l: "Tokens",
            v: tokens > 0 ? formatCompact(tokens) : "-",
            h: "from local agent logs",
            tone: "tokens" as const,
          },
          {
            l: "Spend",
            v: spend > 0 ? `$${spend.toFixed(2)}` : "-",
            h: "logged cost or list price",
            tone: "tokens" as const,
          },
          {
            l: "Water",
            v: formatLiters(waterL),
            h: waterQuip(waterL, profile.handle)?.short || "0.01 ml / token",
            tone: "water" as const,
          },
          {
            l: "Rank",
            v: `#${rank}`,
            h: "global lines board",
            tone: "code" as const,
          },
          {
            l: "Streak",
            v: `${profile.streak_current || 0} days`,
            h: `best ${profile.streak_best || 0}`,
            tone: "code" as const,
          },
        ].map((m) => (
          <div
            key={m.l}
            className="min-w-0 overflow-hidden border border-[var(--line)] bg-[#050505] p-3 sm:p-4"
          >
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              <span
                className={`h-1.5 w-1.5 shrink-0 ${
                  m.tone === "water"
                    ? "bg-[var(--water)]"
                    : m.tone === "tokens"
                      ? "bg-[var(--tokens)]"
                      : "bg-[var(--mint)]"
                }`}
              />
              {m.l}
            </div>
            <div
              className={`mt-2 truncate font-mono text-xl sm:text-2xl ${
                m.tone === "water"
                  ? "text-[var(--water)]"
                  : m.tone === "tokens"
                    ? "text-[var(--tokens)]"
                    : "text-[var(--mint)]"
              }`}
            >
              {m.v}
            </div>
            {m.h ? (
              <div className="mt-1 truncate text-[11px] text-[var(--muted)]">
                {m.h}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-3">
        <WaterRealization liters={waterL} seed={profile.handle} />
      </div>

      <div className="mt-6 max-w-xl sm:mt-8">
        <p className="mb-2 text-[12px] text-[var(--muted)]">
          Refresh with one command
        </p>
        <CopyCommand />
      </div>

      <div className="mt-6 grid min-w-0 gap-4 sm:mt-8 lg:grid-cols-2">
        <AvatarPicker currentUrl={profile.avatar_url} githubUrl={githubAvatar} />
        <VibePicker initial={vibe} />
      </div>

      <div className="mt-4 sm:mt-5">
        <FlexCopy
          handle={profile.handle}
          lines={formatLines(profile.total_lines || 0)}
          tokens={tokens > 0 ? formatCompact(tokens) : "-"}
          water={formatLiters(waterL)}
          rank={rank}
        />
      </div>

      <div className="mt-6 grid min-w-0 gap-4 sm:mt-8 lg:grid-cols-2">
        <div className="min-w-0 border border-[var(--line)] bg-[#050505] p-4 sm:p-5">
          <ActivityHeatmap daily={daily} />
        </div>
        <div className="min-w-0 border border-[var(--line)] bg-[#050505] p-4 sm:p-5">
          <UsageSparkline daily={daily} />
        </div>
      </div>

      <div className="mt-6 sm:mt-8">
        <UsageBreakdown
          sources={aiSources}
          totalTokens={tokens}
          totalSpend={spend}
          totalWater={waterL}
          scanFiles={Number(profile.scan_files) || 0}
          scanSkipped={Number(profile.scan_skipped) || 0}
          integrity={profile.scan_integrity}
        />
      </div>

      <div className="mt-6 sm:mt-8">
        <PrivacyToggle initialPublic={Boolean(profile.is_public)} />
      </div>

      <div className="mt-6 grid min-w-0 gap-6 sm:mt-8 lg:grid-cols-2">
        <div className="min-w-0 overflow-hidden border border-[var(--line)] p-4 sm:p-5">
          <h2 className="text-[13px] text-white">Languages</h2>
          <div className="mt-4">
            <LanguageBars languages={(profile.languages || {}) as Languages} />
          </div>
        </div>
        <div className="min-w-0 overflow-hidden border border-[var(--line)] p-4 sm:p-5">
          <h2 className="text-[13px] text-white">Around you</h2>
          <ul className="mt-4 space-y-3 font-mono text-[13px] text-[var(--muted)]">
            <li className="flex min-w-0 justify-between gap-2">
              <span className="shrink-0">Above</span>
              <span className="truncate text-white">
                {neighbors.above
                  ? `@${neighbors.above.handle} · ${formatLines(neighbors.above.total_lines)}`
                  : "you're #1"}
              </span>
            </li>
            <li className="flex min-w-0 justify-between gap-2">
              <span className="shrink-0">Below</span>
              <span className="truncate text-white">
                {neighbors.below
                  ? `@${neighbors.below.handle} · ${formatLines(neighbors.below.total_lines)}`
                  : "-"}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-6 min-w-0 overflow-hidden border border-[var(--line)] p-4 sm:mt-8 sm:p-5">
        <h2 className="text-[13px] text-white">Sync history</h2>
        <ul className="mt-4 space-y-2">
          {(syncs || []).length === 0 ? (
            <li className="text-[13px] text-[var(--muted)]">
              No syncs yet. Run the CLI in a project folder.
            </li>
          ) : (
            syncs!.map((s) => (
              <li
                key={s.id}
                className="flex justify-between gap-3 border-t border-[var(--line)] pt-2 font-mono text-[12px]"
              >
                <span className="truncate text-white">
                  {formatLines(s.total_lines)} lines
                </span>
                <span className="shrink-0 text-[var(--muted)]">
                  {relativeTime(s.created_at)}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>

      <section className="mt-8 min-w-0 border border-[var(--line)] p-4 sm:mt-10 sm:p-5">
        <h2 className="text-[13px] text-white">Session</h2>
        <p className="mt-1 text-[12px] text-[var(--muted)]">
          Sign out of this browser, or permanently delete your account and
          synced data.
        </p>
        <DangerZone />
      </section>
    </main>
  );
}
