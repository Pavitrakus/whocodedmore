import { createAdminClient } from "@/lib/supabase/admin";
import { getActiveBan, withBanOverlay } from "@/lib/bans";
import { redactBannedProfile } from "@/lib/ban-gate";
import type {
  BoardImpact,
  Languages,
  LeaderboardEntry,
  Neighbor,
  Profile,
} from "@/lib/types";
import { topLanguageShare } from "@/lib/types";

export type BoardPeriod = "today" | "7d" | "30d" | "all";
export type BoardSort = "lines" | "tokens" | "cost" | "water";

function periodStart(period: BoardPeriod): string | null {
  if (period === "all") return null;
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (period === "7d") d.setDate(d.getDate() - 6);
  if (period === "30d") d.setDate(d.getDate() - 29);
  // today → start stays today
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function getBoardImpact(): Promise<BoardImpact> {
  const admin = createAdminClient();
  let rows: {
    handle?: string;
    banned_until?: string | null;
    ban_reason?: string | null;
    ai_tokens?: number;
    ai_estimated_cost?: number;
    water_liters?: number;
  }[] = [];

  const first = await admin
    .from("profiles")
    .select("handle, banned_until, ban_reason, ai_tokens, ai_estimated_cost, water_liters")
    .eq("is_public", true);

  if (first.error) {
    const retry = await admin
      .from("profiles")
      .select("handle, ai_tokens, ai_estimated_cost")
      .eq("is_public", true);
    rows = retry.data || [];
  } else {
    rows = first.data || [];
  }

  let totalTokens = 0;
  let totalSpend = 0;
  let totalWater = 0;
  for (const row of rows) {
    if (
      getActiveBan(
        withBanOverlay({
          handle: String(row.handle || ""),
          banned_until: row.banned_until,
          ban_reason: row.ban_reason,
        })
      )
    ) {
      continue;
    }
    const tokens = Number(row.ai_tokens) || 0;
    totalTokens += tokens;
    totalSpend += Number(row.ai_estimated_cost) || 0;
    const wl = Number(row.water_liters) || 0;
    totalWater += wl > 0 ? wl : (tokens * 0.01) / 1000;
  }
  return { totalTokens, totalSpend, totalWater };
}

export async function getLeaderboard(
  lang?: string,
  period: BoardPeriod = "all",
  sort: BoardSort = "lines"
): Promise<{
  entries: LeaderboardEntry[];
  totalDevs: number;
  totalLines: number;
}> {
  const admin = createAdminClient();
  const from = periodStart(period);

  // Period boards (tokens/$ /water) aggregate from ai_daily when present.
  if (period !== "all" && sort !== "lines") {
    let q = admin
      .from("ai_daily")
      .select("profile_id, tokens, cost_usd, water_liters");
    if (from) q = q.gte("day", from);
    const { data: days, error: dayErr } = await q.limit(50_000);

    if (!dayErr && days?.length) {
      const agg = new Map<
        string,
        { tokens: number; cost: number; water: number }
      >();
      for (const row of days) {
        const id = String(row.profile_id);
        const prev = agg.get(id) || { tokens: 0, cost: 0, water: 0 };
        prev.tokens += Number(row.tokens) || 0;
        prev.cost += Number(row.cost_usd) || 0;
        prev.water += Number(row.water_liters) || 0;
        agg.set(id, prev);
      }
      const ids = [...agg.keys()];
      const { data: profiles } = await admin
        .from("profiles")
        .select("*")
        .eq("is_public", true)
        .in("id", ids);

      let rows = ((profiles ?? []) as Profile[]).map((p) => {
        const a = agg.get(p.id) || { tokens: 0, cost: 0, water: 0 };
        return {
          ...p,
          ai_tokens: a.tokens,
          ai_estimated_cost: Math.round(a.cost * 100) / 100,
          water_liters: Math.round(a.water * 1000) / 1000,
        };
      });

      if (lang) {
        rows = rows.filter(
          (p) =>
            p.top_language?.toLowerCase() === lang.toLowerCase() ||
            Object.keys(p.languages || {}).some(
              (k) => k.toLowerCase() === lang.toLowerCase()
            )
        );
      }

      rows.sort((a, b) => {
        if (sort === "cost")
          return (
            (Number(b.ai_estimated_cost) || 0) -
            (Number(a.ai_estimated_cost) || 0)
          );
        if (sort === "water")
          return (Number(b.water_liters) || 0) - (Number(a.water_liters) || 0);
        return (Number(b.ai_tokens) || 0) - (Number(a.ai_tokens) || 0);
      });

      const entries: LeaderboardEntry[] = rows.slice(0, 200).map((p, i) => ({
        ...redactBannedProfile(withBanOverlay(p)),
        rank: getActiveBan(withBanOverlay(p)) ? 0 : i + 1,
      }));

      return {
        entries,
        totalDevs: entries.length,
        totalLines: entries.reduce(
          (s, p) => s + (getActiveBan(p) ? 0 : p.total_lines || 0),
          0
        ),
      };
    }
    // Fall through to all-time if ai_daily missing / empty.
  }

  const orderCol =
    sort === "tokens"
      ? "ai_tokens"
      : sort === "cost"
        ? "ai_estimated_cost"
        : sort === "water"
          ? "water_liters"
          : "total_lines";

  const { data, error } = await admin
    .from("profiles")
    .select("*")
    .eq("is_public", true)
    .gt(sort === "lines" ? "total_lines" : orderCol, 0)
    .order(orderCol, { ascending: false })
    .limit(200);

  if (error) throw error;

  let rows = (data ?? []) as Profile[];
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
      .sort((a, b) => {
        if (sort === "lines") return b._langLines - a._langLines;
        if (sort === "cost")
          return (
            (Number(b.ai_estimated_cost) || 0) -
            (Number(a.ai_estimated_cost) || 0)
          );
        if (sort === "water")
          return (Number(b.water_liters) || 0) - (Number(a.water_liters) || 0);
        if (sort === "tokens")
          return (Number(b.ai_tokens) || 0) - (Number(a.ai_tokens) || 0);
        return b._langLines - a._langLines;
      })
      .map(({ _langLines: _, ...p }) => p);
  }

  const { count } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true)
    .gt("total_lines", 0);

  const totalLines = ((data ?? []) as Profile[]).reduce((s, p) => {
    if (getActiveBan(withBanOverlay(p))) return s;
    return s + (p.total_lines || 0);
  }, 0);

  const entries: LeaderboardEntry[] = rows.map((p, i) => {
    const overlaid = withBanOverlay(p);
    const banned = Boolean(getActiveBan(overlaid));
    return {
      ...redactBannedProfile(overlaid),
      rank: banned ? 0 : i + 1,
    };
  });

  return { entries, totalDevs: count ?? entries.length, totalLines };
}

export async function getProfileDaily(profileId: string, days = 60) {
  const admin = createAdminClient();
  const from = new Date();
  from.setDate(from.getDate() - (days - 1));
  const y = from.getFullYear();
  const m = String(from.getMonth() + 1).padStart(2, "0");
  const d = String(from.getDate()).padStart(2, "0");
  const { data, error } = await admin
    .from("ai_daily")
    .select("day, tokens, cost_usd, water_liters")
    .eq("profile_id", profileId)
    .gte("day", `${y}-${m}-${d}`)
    .order("day", { ascending: true });
  if (error) return [];
  return (data || []).map((r) => ({
    date: String(r.day),
    tokens: Number(r.tokens) || 0,
    costUsd: Number(r.cost_usd) || 0,
    waterLiters: Number(r.water_liters) || 0,
  }));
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

  const profile = redactBannedProfile(withBanOverlay(data as Profile));
  const ban = getActiveBan(profile);
  const rank = ban ? 0 : await getRank(profile.id, Number(data.total_lines) || 0);
  const { count } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true)
    .gt("total_lines", 0);

  const neighbors = ban
    ? { above: null, below: null }
    : await getNeighbors(Number(data.total_lines) || 0, profile.id);
  const daily = ban ? [] : await getProfileDaily(profile.id);

  return {
    profile,
    rank,
    totalDevs: count ?? 0,
    above: neighbors.above,
    below: neighbors.below,
    topShare: ban
      ? 0
      : topLanguageShare(profile.languages, profile.top_language),
    daily,
    ban,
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
