import { litersFromTokens } from "@/lib/site";
import type { Languages } from "@/lib/types";

/** Pre-listed fictional human board accounts (intelligent bots while the board is small). */
export type BotPersona = {
  id: string;
  handle: string;
  /** Same as handle for display; avatars are generated (not real GH accounts). */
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
 * Fake humans with realistic coding/AI habits.
 * Avatars: DiceBear personas (human faces). Not company brands.
 */
export const BOTS: BotPersona[] = [
  {
    id: "11111111-1111-1111-1111-111111111101",
    handle: "devraj",
    githubLogin: "devraj",
    displayName: "Dev Raj",
    topLanguage: "TypeScript",
    languages: { TypeScript: 920_000, Go: 140_000, CSS: 60_000 },
    baseLines: 1_354_200,
    baseTokens: 52_400_000,
    baseCost: 648,
    baseStreak: 1,
    pace: 1.2,
    sources: [
      {
        source: "Cursor",
        share: 0.55,
        models: [
          { model: "claude-4-sonnet", share: 0.6 },
          { model: "gpt-5", share: 0.4 },
        ],
      },
      {
        source: "Claude Code",
        share: 0.3,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Codex",
        share: 0.15,
        models: [{ model: "gpt-5", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111102",
    handle: "aria_codes",
    githubLogin: "aria_codes",
    displayName: "Aria Nakamura",
    topLanguage: "TypeScript",
    languages: { TypeScript: 780_000, Rust: 210_000, MDX: 90_000 },
    baseLines: 1_218_600,
    baseTokens: 38_900_000,
    baseCost: 472,
    baseStreak: 2,
    pace: 1.1,
    sources: [
      {
        source: "Claude Code",
        share: 0.45,
        models: [
          { model: "claude-4-opus", share: 0.4 },
          { model: "claude-4-sonnet", share: 0.6 },
        ],
      },
      {
        source: "Cursor",
        share: 0.4,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Gemini CLI",
        share: 0.15,
        models: [{ model: "gemini-2.5-pro", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111103",
    handle: "maya_py",
    githubLogin: "maya_py",
    displayName: "Maya Okonkwo",
    topLanguage: "Python",
    languages: { Python: 860_000, TypeScript: 180_000, Shell: 40_000 },
    baseLines: 1_142_900,
    baseTokens: 44_200_000,
    baseCost: 510,
    baseStreak: 1,
    pace: 1.25,
    sources: [
      {
        source: "Cursor",
        share: 0.5,
        models: [
          { model: "claude-4-sonnet", share: 0.5 },
          { model: "gpt-5", share: 0.5 },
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
    id: "11111111-1111-1111-1111-111111111104",
    handle: "kai_go",
    githubLogin: "kai_go",
    displayName: "Kai Ortega",
    topLanguage: "Go",
    languages: { Go: 640_000, TypeScript: 220_000, Rust: 90_000 },
    baseLines: 998_300,
    baseTokens: 27_600_000,
    baseCost: 312,
    baseStreak: 2,
    pace: 0.95,
    sources: [
      {
        source: "Cursor",
        share: 0.4,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Claude Code",
        share: 0.35,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "GitHub Copilot",
        share: 0.25,
        models: [{ model: "gpt-4.1", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111105",
    handle: "samwright",
    githubLogin: "samwright",
    displayName: "Sam Wright",
    topLanguage: "JavaScript",
    languages: { JavaScript: 520_000, TypeScript: 310_000, CSS: 140_000 },
    baseLines: 1_068_700,
    baseTokens: 31_400_000,
    baseCost: 358,
    baseStreak: 1,
    pace: 1.0,
    sources: [
      {
        source: "Cursor",
        share: 0.55,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "GitHub Copilot",
        share: 0.25,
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
    handle: "rina_rs",
    githubLogin: "rina_rs",
    displayName: "Rina Sato",
    topLanguage: "Rust",
    languages: { Rust: 710_000, TypeScript: 120_000, C: 50_000 },
    baseLines: 924_100,
    baseTokens: 19_800_000,
    baseCost: 224,
    baseStreak: 2,
    pace: 0.85,
    sources: [
      {
        source: "Claude Code",
        share: 0.5,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Cursor",
        share: 0.35,
        models: [{ model: "claude-4-sonnet", share: 1 }],
      },
      {
        source: "Codex",
        share: 0.15,
        models: [{ model: "gpt-5", share: 1 }],
      },
    ],
  },
  {
    id: "11111111-1111-1111-1111-111111111107",
    handle: "nakul_dev",
    githubLogin: "nakul_dev",
    displayName: "Nakul Mehta",
    topLanguage: "Python",
    languages: { Python: 690_000, TypeScript: 200_000, SQL: 80_000 },
    baseLines: 1_180_400,
    baseTokens: 41_200_000,
    baseCost: 486,
    baseStreak: 1,
    pace: 1.15,
    sources: [
      {
        source: "Cursor",
        share: 0.45,
        models: [
          { model: "claude-4-sonnet", share: 0.55 },
          { model: "gemini-2.5-pro", share: 0.45 },
        ],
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
    id: "11111111-1111-1111-1111-111111111108",
    handle: "leo_ts",
    githubLogin: "leo_ts",
    displayName: "Leo Tran",
    topLanguage: "TypeScript",
    languages: { TypeScript: 580_000, CSS: 160_000, HTML: 70_000 },
    baseLines: 812_600,
    baseTokens: 16_400_000,
    baseCost: 178,
    baseStreak: 1,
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

/** Human-looking generated avatar (not a company logo). */
export function githubAvatarUrl(login: string) {
  return `https://api.dicebear.com/9.x/personas/png?seed=${encodeURIComponent(login)}&size=160`;
}

/**
 * For bots we deep-link to their public whocodedmore profile (handles are fictional).
 * Real users still use github.com/{login} via GitHubLink when github_login is a real account.
 */
export function githubProfileUrl(login: string) {
  const isBot = BOTS.some(
    (b) => b.handle === login || b.githubLogin === login
  );
  if (isBot) return `https://whocodedmore.com/u/${login}`;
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

/** Board went live ~2026-08-04 — streaks must not exceed real calendar age. */
export const BOARD_LAUNCH_UTC = Date.UTC(2026, 7, 4); // Aug 4, 2026
/** Hard cap while the product is days old (not fake 40d habits). */
export const BOT_STREAK_MAX = 2;

export function daysSinceBoardLaunch(d = new Date()): number {
  const now = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.max(0, Math.floor((now - BOARD_LAUNCH_UTC) / 86_400_000));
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

  // Streaks ≤ days the board has existed (capped at BOT_STREAK_MAX).
  const boardAge = daysSinceBoardLaunch(when);
  const maxPossible = Math.min(BOT_STREAK_MAX, boardAge + 1);
  const streakRoll = hash01(`${bot.handle}:streak:${day}`);
  // ~30% took a day off → shorter streak; rest sit at the max the board allows.
  const streakCurrent =
    maxPossible <= 1
      ? 1
      : streakRoll < 0.3
        ? Math.max(1, maxPossible - 1)
        : maxPossible;
  const streakBest = Math.min(BOT_STREAK_MAX, Math.max(streakCurrent, maxPossible));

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
