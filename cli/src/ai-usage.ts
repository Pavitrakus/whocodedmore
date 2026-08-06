/**
 * AI usage scan for whocodedmore.
 *
 * Reads local coding-agent logs for tokens + estimated $, then applies our
 * water (ml/token) model and shapes the payload for board sync / CLI UI.
 * LOC counting stays separate in count.ts.
 */
import { createHash } from "node:crypto";
import type { DailyUsageEntry } from "./shared.js";
import { entryTotalTokens } from "./shared.js";
import { collectAll } from "./collect.js";
import { detectAntigravity, antigravityNoticeLines } from "./antigravity.js";

export type AiSourceBreakdown = {
  source: string;
  tokens: number;
  costUsd: number;
  waterLiters: number;
  sessions: number;
  basis: "logged-cost" | "list-price" | "mixed" | "subscription" | "none";
  models?: { model: string; tokens: number; costUsd: number }[];
  note?: string;
};

export type AiDaily = {
  date: string;
  tokens: number;
  costUsd: number;
  waterLiters: number;
};

export type AiUsageResult = {
  tokens: number;
  costUsd: number;
  waterLiters: number;
  waterMl: number;
  bySource: AiSourceBreakdown[];
  daily: AiDaily[];
  method: string;
  notes: string[];
  detected: string[];
};

export type AiScanProgress = {
  source: string;
  file?: string;
  ratio: number;
  tokens: number;
  costUsd: number;
  waterLiters: number;
};

/** llm-water-tracker community rate */
export const WATER_ML_PER_TOKEN = 0.01;
export const WATER_CACHE_READ_MULT = 0.1;

const TOOL_LABEL: Record<string, string> = {
  claude: "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
  cline: "Cline",
  roo: "Roo Code",
  continue: "Continue",
  antigravity: "Antigravity",
  gemini: "Gemini CLI",
  copilot: "Copilot",
  opencode: "OpenCode",
  amp: "Amp",
  droid: "Droid",
  goose: "Goose",
  kimi: "Kimi",
  qwen: "Qwen",
  kilo: "Kilo",
  openclaw: "OpenClaw",
  hermes: "Hermes",
  pi: "Pi",
  codebuff: "Codebuff",
};

function waterMlOf(e: DailyUsageEntry): number {
  return (
    (e.inputTokens + e.outputTokens + e.cacheCreationTokens) *
      WATER_ML_PER_TOKEN +
    e.cacheReadTokens * WATER_ML_PER_TOKEN * WATER_CACHE_READ_MULT
  );
}

function labelOf(tool: string): string {
  return TOOL_LABEL[tool] ?? tool;
}

function foldTool(
  tool: string,
  entries: DailyUsageEntry[],
  sessionsHint: number
): {
  source: string;
  tokens: number;
  costUsd: number;
  waterMl: number;
  sessions: number;
  basis: AiSourceBreakdown["basis"];
  models: { model: string; tokens: number; costUsd: number }[];
  days: Map<string, { tokens: number; costUsd: number; waterMl: number }>;
} | null {
  if (!entries.length) return null;
  let tokens = 0;
  let costUsd = 0;
  let waterMl = 0;
  const byModel = new Map<string, { tokens: number; costUsd: number }>();
  const days = new Map<
    string,
    { tokens: number; costUsd: number; waterMl: number }
  >();

  for (const e of entries) {
    const t = entryTotalTokens(e);
    const ml = waterMlOf(e);
    tokens += t;
    costUsd += e.costUSD;
    waterMl += ml;

    const m = byModel.get(e.model) || { tokens: 0, costUsd: 0 };
    m.tokens += t;
    m.costUsd += e.costUSD;
    byModel.set(e.model, m);

    const d = days.get(e.date) || { tokens: 0, costUsd: 0, waterMl: 0 };
    d.tokens += t;
    d.costUsd += e.costUSD;
    d.waterMl += ml;
    days.set(e.date, d);
  }

  const verified = entries.every((e) => e.verified);
  const anyCost = costUsd > 0;
  let basis: AiSourceBreakdown["basis"] = verified
    ? "logged-cost"
    : anyCost
      ? entries.some((e) => e.verified)
        ? "mixed"
        : "list-price"
      : tokens > 0
        ? "list-price"
        : "none";

  if (tool === "cursor" && anyCost) basis = "logged-cost";

  return {
    source: labelOf(tool),
    tokens,
    costUsd,
    waterMl,
    sessions: Math.max(sessionsHint, entries.length),
    basis,
    models: [...byModel.entries()]
      .map(([model, v]) => ({
        model,
        tokens: v.tokens,
        costUsd: Math.round(v.costUsd * 100) / 100,
      }))
      .sort((a, b) => b.tokens - a.tokens)
      .slice(0, 12),
    days,
  };
}

/**
 * Reads local AI coding-agent session logs only. Prompts and code never leave
 * the machine — just token counts, billed/estimated cost, and derived water.
 */
export async function scanAiUsage(
  onProgress?: (p: AiScanProgress) => void
): Promise<AiUsageResult> {
  const notes: string[] = [];
  const detected: string[] = [];

  onProgress?.({
    source: "agents",
    ratio: 0.1,
    tokens: 0,
    costUsd: 0,
    waterLiters: 0,
  });

  const collected = await collectAll();

  onProgress?.({
    source: "fold",
    ratio: 0.85,
    tokens: 0,
    costUsd: 0,
    waterLiters: 0,
  });

  if (detectAntigravity()) {
    detected.push("Antigravity");
    notes.push(...antigravityNoticeLines().map((l) => l.trim()));
  }

  const byTool = new Map<string, DailyUsageEntry[]>();
  for (const e of collected.entries) {
    const list = byTool.get(e.tool) || [];
    list.push(e);
    byTool.set(e.tool, list);
  }

  const sessionHint = new Map<string, number>();
  for (const s of collected.sessions) {
    sessionHint.set(s.tool, (sessionHint.get(s.tool) || 0) + 1);
  }

  let tokens = 0;
  let costUsd = 0;
  let ml = 0;
  const bySource: AiSourceBreakdown[] = [];
  const dayMerge = new Map<
    string,
    { tokens: number; costUsd: number; waterMl: number }
  >();

  let i = 0;
  const tools = [...byTool.keys()].sort();
  for (const tool of tools) {
    const entries = byTool.get(tool)!;
    const folded = foldTool(tool, entries, sessionHint.get(tool) || 0);
    if (!folded) continue;

    detected.push(folded.source);
    tokens += folded.tokens;
    costUsd += folded.costUsd;
    ml += folded.waterMl;

    bySource.push({
      source: folded.source,
      tokens: folded.tokens,
      costUsd: Math.round(folded.costUsd * 100) / 100,
      waterLiters: Math.round((folded.waterMl / 1000) * 1000) / 1000,
      sessions: folded.sessions,
      basis: folded.basis,
      models: folded.models,
    });

    for (const [date, d] of folded.days) {
      const prev = dayMerge.get(date) || { tokens: 0, costUsd: 0, waterMl: 0 };
      prev.tokens += d.tokens;
      prev.costUsd += d.costUsd;
      prev.waterMl += d.waterMl;
      dayMerge.set(date, prev);
    }

    i += 1;
    onProgress?.({
      source: folded.source,
      ratio: 0.85 + (0.1 * i) / Math.max(tools.length, 1),
      tokens,
      costUsd,
      waterLiters: ml / 1000,
    });
  }

  if (!collected.attributionComplete) {
    notes.push("attribution scan partial — provenance store preserved prior fingerprints");
  }

  bySource.sort((a, b) => b.tokens - a.tokens);

  const daily: AiDaily[] = [...dayMerge.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, d]) => ({
      date,
      tokens: d.tokens,
      costUsd: Math.round(d.costUsd * 100) / 100,
      waterLiters: Math.round((d.waterMl / 1000) * 1000) / 1000,
    }));

  const methodParts = [
    "collect",
    collected.entries.length ? "entries" : "empty",
    collected.sessions.length ? "sessions" : null,
  ].filter(Boolean);

  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify({
        tokens,
        costUsd: Math.round(costUsd * 100) / 100,
        sources: bySource.map((s) => [s.source, s.tokens, s.costUsd]),
        days: daily.length,
      })
    )
    .digest("hex")
    .slice(0, 16);

  onProgress?.({
    source: "done",
    ratio: 1,
    tokens,
    costUsd,
    waterLiters: ml / 1000,
  });

  return {
    tokens,
    costUsd: Math.round(costUsd * 100) / 100,
    waterLiters: Math.round((ml / 1000) * 1000) / 1000,
    waterMl: Math.round(ml),
    bySource,
    daily,
    method: `${methodParts.join("+")}:${fingerprint}`,
    notes,
    detected: [...new Set(detected)],
  };
}
