import { createAdminClient } from "@/lib/supabase/admin";
import type {
  BoardImpact,
  Languages,
  LeaderboardEntry,
  Neighbor,
  Profile,
} from "@/lib/types";
import { topLanguageShare } from "@/lib/types";

export async function getBoardImpact(): Promise<BoardImpact> {
  const admin = createAdminClient();
  let rows: {
    ai_tokens?: number;
    ai_estimated_cost?: number;
    water_liters?: number;
  }[] = [];

  const first = await admin
    .from("profiles")
    .select("ai_tokens, ai_estimated_cost, water_liters")
    .eq("is_public", true);

  if (first.error) {
    const retry = await admin
      .from("profiles")
      .select("ai_tokens, ai_estimated_cost")
      .eq("is_public", true);
    rows = retry.data || [];
  } else {
    rows = first.data || [];
  }

  let totalTokens = 0;
  let totalSpend = 0;
  let totalWater = 0;
  for (const row of rows) {
    const tokens = Number(row.ai_tokens) || 0;
    totalTokens += tokens;
    totalSpend += Number(row.ai_estimated_cost) || 0;
    const wl = Number(row.water_liters) || 0;
    totalWater += wl > 0 ? wl : (tokens * 0.01) / 1000;
  }
  return { totalTokens, totalSpend, totalWater };
}

export async function getLeaderboard(lang?: string): Promise<{
  entries: LeaderboardEntry[];
  totalDevs: number;
  totalLines: number;
}> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("*")
    .eq("is_public", true)
    .gt("total_lines", 0)
    .order("total_lines", { ascending: false })
    .limit(200);

  if (error) throw error;

  let rows = (data ?? []) as Profile[];
  if (lang) {
    rows = rows.filter(
      (p) =>
        p.top_language?.toLowerCase() === lang.toLowerCase() ||
        Object.keys(p.languages || {}).some(
          (k) => k.toLowerCase() === lang.toLowerCase()
        )
    );
    if (lang) {
      rows = rows
        .map((p) => {
          const langLines =
            Object.entries(p.languages || {}).find(
              ([k]) => k.toLowerCase() === lang.toLowerCase()
            )?.[1] ?? 0;
          return { ...p, _langLines: langLines };
        })
        .filter((p) => p._langLines > 0)
        .sort((a, b) => b._langLines - a._langLines)
        .map(({ _langLines: _, ...p }) => p);
    }
  }

  const { count } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true)
    .gt("total_lines", 0);

  const totalLines = ((data ?? []) as Profile[]).reduce(
    (s, p) => s + (p.total_lines || 0),
    0
  );

  const entries: LeaderboardEntry[] = rows.map((p, i) => ({
    ...p,
    rank: i + 1,
  }));

  return { entries, totalDevs: count ?? entries.length, totalLines };
}

export async function getProfileByHandle(handle: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("*")
    .eq("handle", handle.toLowerCase())
    .eq("is_public", true)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const profile = data as Profile;
  const rank = await getRank(profile.id, profile.total_lines);
  const { count } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true)
    .gt("total_lines", 0);

  const neighbors = await getNeighbors(profile.total_lines, profile.id);

  return {
    profile,
    rank,
    totalDevs: count ?? 0,
    above: neighbors.above,
    below: neighbors.below,
    topShare: topLanguageShare(profile.languages, profile.top_language),
  };
}

export async function getRank(userId: string, totalLines: number) {
  const admin = createAdminClient();
  const { count } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true)
    .gt("total_lines", totalLines);

  return (count ?? 0) + 1;
}

export async function getNeighbors(
  totalLines: number,
  userId: string
): Promise<{ above: Neighbor; below: Neighbor }> {
  const admin = createAdminClient();

  const { data: aboveRows } = await admin
    .from("profiles")
    .select("handle, total_lines, id")
    .eq("is_public", true)
    .gt("total_lines", totalLines)
    .neq("id", userId)
    .order("total_lines", { ascending: true })
    .limit(1);

  const { data: belowRows } = await admin
    .from("profiles")
    .select("handle, total_lines, id")
    .eq("is_public", true)
    .lt("total_lines", totalLines)
    .neq("id", userId)
    .order("total_lines", { ascending: false })
    .limit(1);

  const aboveRaw = aboveRows?.[0];
  const belowRaw = belowRows?.[0];

  return {
    above: aboveRaw
      ? {
          handle: aboveRaw.handle,
          total_lines: aboveRaw.total_lines,
          rank: await getRank(aboveRaw.id, aboveRaw.total_lines),
        }
      : null,
    below: belowRaw
      ? {
          handle: belowRaw.handle,
          total_lines: belowRaw.total_lines,
          rank: await getRank(belowRaw.id, belowRaw.total_lines),
        }
      : null,
  };
}

export function pickTopLanguage(languages: Languages): string | null {
  const entries = Object.entries(languages);
  if (!entries.length) return null;
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}
