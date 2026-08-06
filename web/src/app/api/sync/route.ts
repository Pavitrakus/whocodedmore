import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getNeighbors,
  getRank,
  pickTopLanguage,
} from "@/lib/leaderboard";
import type { Languages, SyncResponse } from "@/lib/types";
import { topLanguageShare } from "@/lib/types";

const MAX_LINES = 25_000_000;
/** Lifetime token ceiling — reject (never clamp) above this. */
const MAX_TOKENS = 500_000_000;
const MAX_COST = 50_000;
const MAX_WATER_L = 5_000;

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    }
  );

  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser(token);

  if (userError || !user) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  // Hard gate from JWT metadata — never soft-fail past a known ban.
  const { rejectIfBannedUser } = await import("@/lib/ban-gate");
  const blocked = rejectIfBannedUser(user);
  if (blocked) return blocked;

  const { ensureProfile } = await import("@/lib/profile");
  const { getActiveBan } = await import("@/lib/bans");
  try {
    const profile = await ensureProfile(user);
    const ban = getActiveBan(profile);
    if (ban) {
      const { banJson } = await import("@/lib/ban-gate");
      return banJson(ban);
    }
  } catch {
    /* profile bootstrap soft-fail — JWT-level ban already checked above */
  }

  let body: {
    total_lines?: number;
    languages?: Languages;
    commit_count?: number;
    ai_tokens?: number;
    ai_estimated_cost?: number;
    water_liters?: number;
    ai_daily?: unknown;
    scan?: {
      files?: number;
      skipped?: number;
      integrity?: string;
      ai_method?: string;
      ai_sources?: unknown;
    };
  };

  type AiSource = {
    source: string;
    tokens: number;
    costUsd: number;
    waterLiters: number;
    sessions: number;
    basis: string;
    models?: { model: string; tokens: number; costUsd: number }[];
    note?: string;
  };

  const sanitizeSources = (raw: unknown): AiSource[] => {
    if (!Array.isArray(raw)) return [];
    return raw
      .slice(0, 16)
      .map((item) => {
        const r = (item || {}) as Record<string, unknown>;
        const modelsRaw = Array.isArray(r.models) ? r.models : [];
        const models = modelsRaw
          .slice(0, 12)
          .map((m) => {
            const mm = (m || {}) as Record<string, unknown>;
            return {
              model: String(mm.model ?? "unknown").slice(0, 80),
              tokens: Math.min(
                MAX_TOKENS,
                Math.max(0, Math.floor(Number(mm.tokens) || 0))
              ),
              costUsd:
                Math.round(
                  Math.min(MAX_COST, Math.max(0, Number(mm.costUsd) || 0)) * 100
                ) / 100,
            };
          })
          .filter((m) => m.tokens > 0 || m.costUsd > 0);
        const note =
          typeof r.note === "string" ? r.note.slice(0, 160) : undefined;
        return {
          source: String(r.source ?? "unknown").slice(0, 40),
          tokens: Math.min(
            MAX_TOKENS,
            Math.max(0, Math.floor(Number(r.tokens) || 0))
          ),
          costUsd:
            Math.round(
              Math.min(MAX_COST, Math.max(0, Number(r.costUsd) || 0)) * 100
            ) / 100,
          waterLiters:
            Math.round(
              Math.min(MAX_WATER_L, Math.max(0, Number(r.waterLiters) || 0)) *
                1000
            ) / 1000,
          sessions: Math.max(0, Math.floor(Number(r.sessions) || 0)),
          basis: String(r.basis ?? "none").slice(0, 20),
          models: models.length ? models : undefined,
          note,
        };
      })
      .filter((s) => s.tokens > 0 || s.costUsd > 0 || Boolean(s.note))
      .sort((a, b) => b.tokens - a.tokens);
  };

  type DailyRow = {
    date: string;
    tokens: number;
    costUsd: number;
    waterLiters: number;
  };

  const sanitizeDaily = (raw: unknown): DailyRow[] => {
    if (!Array.isArray(raw)) return [];
    const byDate = new Map<string, DailyRow>();
    for (const item of raw.slice(0, 800)) {
      const r = (item || {}) as Record<string, unknown>;
      const date = String(r.date || "").slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const tokens = Math.min(
        MAX_TOKENS,
        Math.max(0, Math.floor(Number(r.tokens) || 0))
      );
      const costUsd =
        Math.round(
          Math.min(MAX_COST, Math.max(0, Number(r.costUsd) || 0)) * 100
        ) / 100;
      const waterLiters =
        Math.round(
          Math.min(MAX_WATER_L, Math.max(0, Number(r.waterLiters) || 0)) * 1000
        ) / 1000;
      if (tokens <= 0 && costUsd <= 0) continue;
      const prev = byDate.get(date) || {
        date,
        tokens: 0,
        costUsd: 0,
        waterLiters: 0,
      };
      prev.tokens = Math.min(MAX_TOKENS, prev.tokens + tokens);
      prev.costUsd = Math.round((prev.costUsd + costUsd) * 100) / 100;
      prev.waterLiters =
        Math.round((prev.waterLiters + waterLiters) * 1000) / 1000;
      byDate.set(date, prev);
    }
    return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const languages = body.languages || {};
  const sumLang = Object.values(languages).reduce((a, b) => a + (b || 0), 0);
  let total_lines = Math.max(
    0,
    Math.floor(body.total_lines ?? sumLang)
  );

  // Integrity: language sum must match (within 1) - blocks naive forged totals
  if (Object.keys(languages).length && Math.abs(total_lines - sumLang) > 1) {
    return NextResponse.json(
      { error: "Language totals do not match total_lines" },
      { status: 400 }
    );
  }

  if (total_lines > MAX_LINES) {
    return NextResponse.json(
      { error: "total_lines exceeds authenticity cap" },
      { status: 400 }
    );
  }

  const commit_count = Math.max(0, Math.floor(body.commit_count || 0));
  const ai_tokens = Math.max(0, Math.floor(Number(body.ai_tokens) || 0));
  const ai_estimated_cost = Math.max(0, Number(body.ai_estimated_cost) || 0);
  const water_liters = Math.max(0, Number(body.water_liters) || 0);

  if (ai_tokens > MAX_TOKENS) {
    return NextResponse.json(
      { error: "ai_tokens exceeds authenticity cap" },
      { status: 400 }
    );
  }
  if (ai_estimated_cost > MAX_COST) {
    return NextResponse.json(
      { error: "ai_estimated_cost exceeds authenticity cap" },
      { status: 400 }
    );
  }
  if (water_liters > MAX_WATER_L) {
    return NextResponse.json(
      { error: "water_liters exceeds authenticity cap" },
      { status: 400 }
    );
  }

  const top_language = pickTopLanguage(languages);

  const ai_sources = sanitizeSources(body.scan?.ai_sources);
  const ai_daily = sanitizeDaily(body.ai_daily);
  const sourceTokenSum = ai_sources.reduce((a, s) => a + s.tokens, 0);

  // Never accept a headline token/$ number without a matching breakdown.
  // (Old bug: mismatched sources were dropped while forged totals were kept.)
  if (ai_tokens > 0) {
    if (ai_sources.length === 0) {
      return NextResponse.json(
        { error: "ai_sources breakdown required when reporting tokens" },
        { status: 400 }
      );
    }
    if (Math.abs(sourceTokenSum - ai_tokens) > Math.max(1000, ai_tokens * 0.02)) {
      return NextResponse.json(
        { error: "ai_sources totals do not match ai_tokens" },
        { status: 400 }
      );
    }
  }

  const verifiedSources = ai_sources;

  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  // Soft anti-fraud: refuse 100× overnight line explosions without GitHub-scale
  if (existing && existing.total_lines > 10_000) {
    const prev = Number(existing.total_lines) || 0;
    if (total_lines > prev * 50 && total_lines - prev > 500_000) {
      return NextResponse.json(
        {
          error:
            "Sudden line spike blocked. Re-scan a real project folder, or contact support if this is legitimate.",
        },
        { status: 400 }
      );
    }
  }

  // Soft anti-fraud: refuse absurd overnight token explosions
  if (existing && Number(existing.ai_tokens) > 100_000) {
    const prevT = Number(existing.ai_tokens) || 0;
    if (ai_tokens > prevT * 20 && ai_tokens - prevT > 50_000_000) {
      return NextResponse.json(
        {
          error:
            "Sudden token spike blocked. Re-run a fresh local scan, or contact support if this is legitimate.",
        },
        { status: 400 }
      );
    }
  }

  const profilePatch: Record<string, unknown> = {
    total_lines,
    commit_count,
    languages,
    top_language,
    ai_tokens,
    ai_estimated_cost,
    water_liters,
    ai_sources: verifiedSources,
    scan_files: Math.max(0, Math.floor(Number(body.scan?.files) || 0)),
    scan_skipped: Math.max(0, Math.floor(Number(body.scan?.skipped) || 0)),
    scan_integrity: String(body.scan?.integrity || "").slice(0, 64) || null,
    last_synced_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (!existing) {
    const handle = (
      user.user_metadata?.user_name ||
      user.user_metadata?.preferred_username ||
      user.email?.split("@")[0] ||
      `dev_${user.id.slice(0, 8)}`
    ).toLowerCase();

    const { error: upsertErr } = await admin.from("profiles").upsert({
      id: user.id,
      handle,
      github_id: user.user_metadata?.provider_id || user.user_metadata?.sub,
      avatar_url: user.user_metadata?.avatar_url,
      display_name:
        user.user_metadata?.full_name || user.user_metadata?.name || handle,
      is_public: true,
      ...profilePatch,
    });
    if (upsertErr) {
      return NextResponse.json({ error: upsertErr.message }, { status: 500 });
    }
  } else {
    const { error: updErr } = await admin
      .from("profiles")
      .update(profilePatch)
      .eq("id", user.id);
    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }
  }

  await admin.from("syncs").insert({
    user_id: user.id,
    total_lines,
    languages,
  });

  if (ai_daily.length) {
    const rows = ai_daily.map((d) => ({
      profile_id: user.id,
      day: d.date,
      tokens: d.tokens,
      cost_usd: d.costUsd,
      water_liters: d.waterLiters,
      updated_at: new Date().toISOString(),
    }));
    // Best-effort; older DBs without the migration still accept the sync.
    await admin.from("ai_daily").upsert(rows, { onConflict: "profile_id,day" });
  }

  const { recomputeStreak } = await import("@/lib/streak");
  await recomputeStreak(user.id);

  const { data: profile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return NextResponse.json({ error: "Profile missing" }, { status: 500 });
  }

  const rank = await getRank(user.id, total_lines);
  const { count } = await admin
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("is_public", true)
    .gt("total_lines", 0);

  const neighbors = await getNeighbors(total_lines, user.id);
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://whocodedmore.com";

  const response: SyncResponse & {
    ai_tokens: number;
    ai_estimated_cost: number;
    water_liters: number;
  } = {
    handle: profile.handle,
    total_lines,
    rank,
    total_devs: count ?? 0,
    top_language,
    top_language_share: topLanguageShare(languages, top_language),
    above: neighbors.above,
    below: neighbors.below,
    profile_url: `${site}/u/${profile.handle}`,
    ai_tokens,
    ai_estimated_cost: Math.round(ai_estimated_cost * 100) / 100,
    water_liters: Math.round(water_liters * 1000) / 1000,
  };

  return NextResponse.json(response);
}
