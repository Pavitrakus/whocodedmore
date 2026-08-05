import { litersFromTokens } from "@/lib/site";
import type { Languages } from "@/lib/types";

/** Pre-listed board accounts with real public GitHub logins (avatars + links always work). */
export type BotPersona = {
  id: string;
  handle: string;
  githubLogin: string;
  displayName: string;
  topLanguage: string;
  languages: Languages;
  baseLines: number;
  baseTokens: number;
  baseCost: number;
  baseStreak: number;
  pace: number;
  sources: {
    source: string;
    share: number;
    models: { model: string; share: number }[];
  }[];
};

/**
 * Real GitHub org/user logins so avatars and profile links resolve.
 * Marked is_bot in DB; used while the early board needs visible activity.
 */
export const BOTS: BotPersona[] = [
  {
    id: "11111111-1111-1111-1111-111111111101",
    handle: "vercel",
    githubLogin: "vercel",
    displayName: "Vercel",
    topLanguage: "TypeScript",
    languages: { TypeScript: 980_000, MDX: 120_000, CSS: 80_000 },
    baseLines: 1_384_200,
    baseTokens: 58_200_000,
    baseCost: 712,
    baseStreak: 28,
    pace: 1.2,
    sources: [
      {
        source: "Cursor",
        share: 0.5,
        models: [
          { model: "claude-4-sonnet", share: 0.55 },
          { model: "gpt-5", share: 0.45 },
        ],
      },
      {
        source: "Claude Code",
        share: 0.3,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Codex",
        share: 0.2,
        models: [{ model: "gpt-5", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111102",
    handle: "supabase",
    githubLogin: "supabase",
    displayName: "Supabase",
    topLanguage: "TypeScript",
    languages: { TypeScript: 720_000, PLpgSQL: 310_000, Rust: 90_000 },
    baseLines: 1_258_400,
    baseTokens: 41_800_000,
    baseCost: 498,
    baseStreak: 24,
    pace: 1.1,
    sources: [
      {
        source: "Cursor",
        share: 0.4,
        models: [
          { model: "claude-4-sonnet", share: 0.5 },
          { model: "gpt-5", share: 0.5 },
        ],
      },
      {
        source: "Claude Code",
        share: 0.35,
        models: [{ model: "claude-4-opus", share: 1 }],
      },
      {
        source: "GitHub Copilot",
        share: 0.25,
        models: [{ model: "gpt-4.1", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111103",
    handle: "prisma",
    githubLogin: "prisma",
    displayName: "Prisma",
    topLanguage: "TypeScript",
    languages: { TypeScript: 860_000, Rust: 180_000, Go: 40_000 },
    baseLines: 1_162_900,
    baseTokens: 33_400_000,
    baseCost: 402,
    baseStreak: 19,
    pace: 1.0,
    sources: [
      {
        source: "Cursor",
        share: 0.55,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Claude Code",
        share: 0.25,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Codex",
        share: 0.2,
        models: [{ model: "gpt-5", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111104",
    handle: "neondatabase",
    githubLogin: "neondatabase",
    displayName: "Neon",
    topLanguage: "Rust",
    languages: { Rust: 640_000, TypeScript: 280_000, Go: 70_000 },
    baseLines: 1_048_300,
    baseTokens: 29_100_000,
    baseCost: 356,
    baseStreak: 15,
    pace: 1.05,
    sources: [
      {
        source: "Cursor",
        share: 0.45,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Claude Code",
        share: 0.35,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Gemini CLI",
        share: 0.2,
        models: [{ model: "gemini-2.5-pro", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111105",
    handle: "withastro",
    githubLogin: "withastro",
    displayName: "Astro",
    topLanguage: "TypeScript",
    languages: { TypeScript: 520_000, MDX: 190_000, CSS: 140_000 },
    baseLines: 918_700,
    baseTokens: 24_600_000,
    baseCost: 278,
    baseStreak: 12,
    pace: 0.95,
    sources: [
      {
        source: "Cursor",
        share: 0.5,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "GitHub Copilot",
        share: 0.3,
        models: [{ model: "gpt-4.1", share: 1 }],
      },
      {
        source: "Claude Code",
        share: 0.2,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111106",
    handle: "nestjs",
    githubLogin: "nestjs",
    displayName: "NestJS",
    topLanguage: "TypeScript",
    languages: { TypeScript: 710_000, JavaScript: 90_000, Shell: 30_000 },
    baseLines: 1_012_100,
    baseTokens: 21_400_000,
    baseCost: 241,
    baseStreak: 17,
    pace: 0.9,
    sources: [
      {
        source: "Cursor",
        share: 0.55,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Claude Code",
        share: 0.45,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111107",
    handle: "remix-run",
    githubLogin: "remix-run",
    displayName: "Remix",
    topLanguage: "TypeScript",
    languages: { TypeScript: 580_000, JavaScript: 160_000, CSS: 70_000 },
    baseLines: 842_400,
    baseTokens: 18_200_000,
    baseCost: 198,
    baseStreak: 11,
    pace: 0.85,
    sources: [
      {
        source: "Claude Code",
        share: 0.45,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Cursor",
        share: 0.35,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Codex",
        share: 0.2,
        models: [{ model: "gpt-5", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111108",
    handle: "drizzle-team",
    githubLogin: "drizzle-team",
    displayName: "Drizzle",
    topLanguage: "TypeScript",
    languages: { TypeScript: 490_000, SQL: 120_000, JavaScript: 40_000 },
    baseLines: 728_600,
    baseTokens: 15_800_000,
    baseCost: 172,
    baseStreak: 9,
    pace: 0.8,
    sources: [
      {
        source: "Cursor",
        share: 0.6,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "GitHub Copilot",
        share: 0.4,
        models: [{ model: "gpt-4.1", share: 1 }],
      },
    ],
  },
];

export function githubAvatarUrl(login: string) {
  return `https://github.com/${login}.png?size=160`;
}

export function githubProfileUrl(login: string) {
  return `https://github.com/${login}`;
}

export function hash01(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10_000) / 10_000;
}

export function utcDayKey(d = new Date()): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function daysSinceEpoch(d = new Date()): number {
  const epoch = Date.UTC(2026, 0, 1);
  const now = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.max(0, Math.floor((now - epoch) / 86_400_000));
}

export type BotSnapshot = {
  handle: string;
  githubLogin: string;
  displayName: string;
  avatarUrl: string;
  totalLines: number;
  commitCount: number;
  languages: Languages;
  topLanguage: string;
  aiTokens: number;
  aiCost: number;
  waterLiters: number;
  streakCurrent: number;
  streakBest: number;
  lastSyncedAt: string;
  dayTokens: number;
  dayCost: number;
  dayWater: number;
  aiSources: {
    source: string;
    tokens: number;
    costUsd: number;
    waterLiters: number;
    sessions: number;
    basis: string;
    models: { model: string; tokens: number; costUsd: number }[];
  }[];
};

export function snapshotBot(bot: BotPersona, when = new Date()): BotSnapshot {
  const day = utcDayKey(when);
  const age = daysSinceEpoch(when);
  const mood = hash01(`${bot.handle}:${day}`);
  const weekend =
    when.getUTCDay() === 0 || when.getUTCDay() === 6 ? 0.55 : 1;

  const dailyLines = Math.round(
    (480 + mood * 920) * bot.pace * weekend + age * 0.4
  );
  const dailyTokens = Math.round(
    (85_000 + mood * 220_000) * bot.pace * weekend
  );
  const dailyCost =
    Math.round(((dailyTokens / 1_000_000) * (3.2 + mood * 4.8)) * 100) / 100;

  let accruedLines = 0;
  let accruedTokens = 0;
  let accruedCost = 0;
  for (let i = 0; i < age; i++) {
    const past = new Date(Date.UTC(2026, 0, 1 + i));
    const key = utcDayKey(past);
    const m = hash01(`${bot.handle}:${key}`);
    const w =
      past.getUTCDay() === 0 || past.getUTCDay() === 6 ? 0.55 : 1;
    accruedLines += Math.round((480 + m * 920) * bot.pace * w);
    const t = Math.round((85_000 + m * 220_000) * bot.pace * w);
    accruedTokens += t;
    accruedCost += (t / 1_000_000) * (3.2 + m * 4.8);
  }

  const totalLines = bot.baseLines + accruedLines + dailyLines;
  const aiTokens = bot.baseTokens + accruedTokens + dailyTokens;
  const aiCost =
    Math.round((bot.baseCost + accruedCost + dailyCost) * 100) / 100;
  const waterLiters = Math.round(litersFromTokens(aiTokens) * 1000) / 1000;
  const dayWater = Math.round(litersFromTokens(dailyTokens) * 1000) / 1000;

  const streakBump = Math.floor(hash01(`${bot.handle}:streak:${day}`) * 3);
  const streakCurrent = Math.min(90, bot.baseStreak + (age % 17) + streakBump);
  const streakBest = Math.max(bot.baseStreak + 12, streakCurrent);

  const scale = Object.values(bot.languages).reduce((a, b) => a + b, 0) || 1;
  const languages: Languages = {};
  for (const [k, v] of Object.entries(bot.languages)) {
    languages[k] = Math.round((v / scale) * totalLines);
  }

  const aiSources = bot.sources.map((s) => {
    const tokens = Math.round(aiTokens * s.share);
    const costUsd = Math.round(aiCost * s.share * 100) / 100;
    const models = s.models.map((m) => ({
      model: m.model,
      tokens: Math.round(tokens * m.share),
      costUsd: Math.round(costUsd * m.share * 100) / 100,
    }));
    return {
      source: s.source,
      tokens,
      costUsd,
      waterLiters: Math.round(litersFromTokens(tokens) * 1000) / 1000,
      sessions: Math.max(3, Math.round(12 * s.share * bot.pace + mood * 8)),
      basis: "list-price" as const,
      models,
    };
  });

  const synced = new Date(
    Date.UTC(
      when.getUTCFullYear(),
      when.getUTCMonth(),
      when.getUTCDate(),
      8 + Math.floor(mood * 10),
      Math.floor(hash01(`${bot.handle}:min`) * 60)
    )
  );

  return {
    handle: bot.handle,
    githubLogin: bot.githubLogin,
    displayName: bot.displayName,
    avatarUrl: githubAvatarUrl(bot.githubLogin),
    totalLines,
    commitCount: Math.round(totalLines / 42),
    languages,
    topLanguage: bot.topLanguage,
    aiTokens,
    aiCost,
    waterLiters,
    streakCurrent,
    streakBest,
    lastSyncedAt: synced.toISOString(),
    dayTokens: dailyTokens,
    dayCost: dailyCost,
    dayWater,
    aiSources,
  };
}
