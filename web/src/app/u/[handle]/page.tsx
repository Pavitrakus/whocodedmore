import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { LanguageBars } from "@/components/LanguageBars";
import { ShareActions } from "@/components/ShareActions";
import { GitHubStarButton } from "@/components/GitHubStarButton";
import { UsageBreakdown, type AiSource } from "@/components/UsageBreakdown";
import { UsageSparkline } from "@/components/UsageSparkline";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { Avatar } from "@/components/Avatar";
import { GitHubLink } from "@/components/GitHubLink";
import { WaterRealization } from "@/components/WaterRealization";
import { getProfileByHandle } from "@/lib/leaderboard";
import { formatCompact, formatLines, relativeTime } from "@/lib/types";
import { formatLiters, litersFromTokens } from "@/lib/site";
import { vibeLabel, parseVibe } from "@/lib/avatars";
import { waterQuip } from "@/lib/water-quips";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const data = await getProfileByHandle(handle);
  if (!data) return { title: "Not found" };

  if (data.ban) {
    return {
      title: `@${data.profile.handle} · banned`,
      description: data.ban.reason,
      robots: { index: false, follow: false },
    };
  }

  const tokens = Number(data.profile.ai_tokens) || 0;
  const title = `@${data.profile.handle}`;
  const description = `${formatLines(data.profile.total_lines)} lines · rank #${data.rank}${
    tokens > 0 ? ` · ${formatCompact(tokens)} tokens` : ""
  }. Track tokens, water, and code on whocodedmore.`;

  return {
    title,
    description,
    openGraph: {
      title: `${title} · whocodedmore`,
      description,
      url: `https://whocodedmore.com/u/${data.profile.handle}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · whocodedmore`,
      description,
    },
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const data = await getProfileByHandle(handle);
  if (!data) notFound();

  const { profile, rank, totalDevs, above, below, topShare, daily, ban } = data;

  if (ban) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-red-400/80">
          account suspended
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-white">
          @{profile.handle}
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted)]">
          {ban.reason}
        </p>
        <p className="mt-6 text-[12px] text-red-400/80">
          Stats hidden · banned for suspicious activity
        </p>
        <Link
          href="/app"
          className="mt-10 text-[13px] text-[var(--muted)] hover:text-white"
        >
          ← back to board
        </Link>
      </main>
    );
  }

  const tokens = Number(profile.ai_tokens) || 0;
  const spend = Number(profile.ai_estimated_cost) || 0;
  const water =
    Number(profile.water_liters) > 0
      ? Number(profile.water_liters)
      : litersFromTokens(tokens);
  const sources = (
    Array.isArray((profile as { ai_sources?: unknown }).ai_sources)
      ? (profile as { ai_sources?: unknown }).ai_sources
      : []
  ) as AiSource[];

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-5 pb-20 md:px-8">
      <div className="app-enter">
        <div className="flex flex-wrap items-center justify-between gap-3 pt-8">
          <Link
            href="/app"
            className="text-[13px] text-[var(--muted)] transition hover:text-[var(--mint)]"
          >
            ← board
          </Link>
          <GitHubStarButton compact />
        </div>

        <div className="mt-8 flex items-center gap-4">
          <Avatar
            src={profile.avatar_url}
            handle={profile.github_login || profile.handle}
            size={56}
            className="h-14 w-14"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-2xl font-semibold text-white">
                @{profile.handle}
              </h1>
              <GitHubLink login={profile.github_login || profile.handle} />
            </div>
            <p className="truncate text-[13px] text-[var(--muted)]">
              {profile.display_name}
              {vibeLabel(parseVibe(profile.bio))
                ? ` · ${vibeLabel(parseVibe(profile.bio))}`
                : ""}
              {profile.streak_current
                ? ` · ${profile.streak_current}d streak`
                : ""}
              {profile.last_synced_at
                ? ` · synced ${relativeTime(profile.last_synced_at)}`
                : " · not synced yet"}
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric
            label="Lines of code"
            value={formatCompact(profile.total_lines)}
            hint={
              profile.top_language
                ? `${profile.top_language}${topShare ? ` ${topShare}%` : ""}`
                : "authentic scan"
            }
            tone="code"
          />
          <Metric
            label="Tokens"
            value={tokens > 0 ? formatCompact(tokens) : "-"}
            hint="local agent logs"
            tone="tokens"
          />
          <Metric
            label="Spend"
            value={spend > 0 ? `$${formatCompact(spend)}` : "-"}
            hint="logged or list price"
            tone="tokens"
          />
          <Metric
            label="Water"
            value={formatLiters(water)}
            hint={
              waterQuip(water, profile.handle)?.short || "0.01 ml / token"
            }
            tone="water"
          />
        </div>

        <WaterRealization liters={water} seed={profile.handle} />

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <div className="border border-[var(--line)] bg-[#050505] p-5">
            <ActivityHeatmap daily={daily || []} />
          </div>
          <div className="border border-[var(--line)] bg-[#050505] p-5">
            <UsageSparkline daily={daily || []} />
          </div>
        </div>

        <div className="mt-8 border border-[var(--line)] bg-[#050505] p-5">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
            global rank
          </p>
          <p className="mt-2 font-mono text-5xl font-semibold tracking-tight text-[var(--mint)]">
            #{rank}
            <span className="ml-3 text-base font-normal text-[var(--muted)]">
              of {formatLines(totalDevs)} devs
            </span>
          </p>
          <div className="mt-5 grid gap-3 border-t border-[var(--line)] pt-4 text-[13px] sm:grid-cols-2">
            <Neighbor label="Just above" entry={above} fallback="you're #1" />
            <Neighbor label="Just below" entry={below} fallback="end of board" />
          </div>
        </div>

        <div className="mt-8">
          <UsageBreakdown
            sources={sources}
            totalTokens={tokens}
            totalSpend={spend}
            totalWater={water}
            scanFiles={Number((profile as { scan_files?: number }).scan_files) || 0}
            scanSkipped={
              Number((profile as { scan_skipped?: number }).scan_skipped) || 0
            }
            integrity={
              (profile as { scan_integrity?: string | null }).scan_integrity
            }
          />
        </div>

        <div className="mt-8 border border-[var(--line)] p-5">
          <h2 className="text-[13px] text-white">Languages</h2>
          <div className="mt-4">
            <LanguageBars languages={profile.languages} />
          </div>
        </div>

        <div className="mt-8">
          <ShareActions handle={profile.handle} />
        </div>
      </div>
    </main>
  );
}

function Metric({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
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
    <div className="min-w-0 overflow-hidden border border-[var(--line)] bg-[#050505] p-4">
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
        <span className={`h-1.5 w-1.5 ${dot}`} />
        {label}
      </div>
      <div className={`mt-2 truncate font-mono text-2xl ${color}`}>{value}</div>
      <div className="mt-1 truncate text-[11px] text-[var(--muted)]">{hint}</div>
    </div>
  );
}

function Neighbor({
  label,
  entry,
  fallback,
}: {
  label: string;
  entry: { handle: string; total_lines: number } | null;
  fallback: string;
}) {
  return (
    <div className="min-w-0">
      <span className="text-[var(--muted)]">{label}</span>
      <div className="mt-1 truncate font-mono text-white">
        {entry ? (
          <Link href={`/u/${entry.handle}`} className="hover:text-[var(--mint)]">
            @{entry.handle}{" "}
            <span className="text-[var(--muted)]">
              {formatCompact(entry.total_lines)}
            </span>
          </Link>
        ) : (
          <span className="text-[var(--mint)]">{fallback}</span>
        )}
      </div>
    </div>
  );
}
