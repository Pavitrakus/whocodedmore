export type Languages = Record<string, number>;

export type Profile = {
  id: string;
  github_id: string | null;
  handle: string;
  avatar_url: string | null;
  display_name: string | null;
  total_lines: number;
  commit_count: number;
  languages: Languages;
  top_language: string | null;
  last_synced_at: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  ai_tokens?: number;
  ai_estimated_cost?: number;
  water_liters?: number;
  streak_current?: number;
  streak_best?: number;
  github_login?: string | null;
  is_bot?: boolean;
  bio?: string | null;
  ai_sources?: unknown;
  scan_files?: number;
  scan_skipped?: number;
  scan_integrity?: string | null;
  onboarded_at?: string | null;
  banned_until?: string | null;
  ban_reason?: string | null;
};

export type LeaderboardEntry = Profile & {
  rank: number;
};

export type BoardImpact = {
  totalTokens: number;
  totalSpend: number;
  totalWater: number;
};

export type Neighbor = {
  handle: string;
  total_lines: number;
  rank: number;
} | null;

export type SyncResponse = {
  handle: string;
  total_lines: number;
  rank: number;
  total_devs: number;
  top_language: string | null;
  top_language_share: number;
  above: Neighbor;
  below: Neighbor;
  profile_url: string;
};

export function formatLines(n: number): string {
  return new Intl.NumberFormat("en-US").format(n);
}

/** Compact: 1.2K → 3.5M → 1.1B → 2.0T (never stuck on huge M like 3457.8M). */
export function formatCompact(n: number): string {
  const v = Number(n) || 0;
  if (!Number.isFinite(v) || v === 0) return "0";
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  const trim = (x: number) => {
    const s = x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(1);
    return s.replace(/\.0$/, "");
  };
  if (abs >= 1_000_000_000_000)
    return `${sign}${trim(abs / 1_000_000_000_000)}T`;
  if (abs >= 1_000_000_000) return `${sign}${trim(abs / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${sign}${trim(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}${trim(abs / 1_000)}K`;
  return sign + formatLines(Math.round(abs));
}

export function topLanguageShare(languages: Languages, top: string | null): number {
  if (!top || !languages[top]) return 0;
  const total = Object.values(languages).reduce((a, b) => a + b, 0);
  if (!total) return 0;
  return Math.round((languages[top] / total) * 100);
}

export function relativeTime(iso: string | null): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
