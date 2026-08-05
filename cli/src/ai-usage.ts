import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { estimateCostUsd } from "./pricing.js";
import { collectCursorUsage } from "./cursor.js";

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
  /** Calendar-day rollups when logs/API expose timestamps (Cursor, Claude, …). */
  daily: AiDaily[];
  method: string;
  notes: string[];
  /** tools that were present on disk even if they yielded 0 tokens */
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

type OnFile = (file: string, tally: SourceTally) => void;

/** llm-water-tracker community rate */
export const WATER_ML_PER_TOKEN = 0.01;
export const WATER_CACHE_READ_MULT = 0.1;

const MAX_TOKENS_PER_FILE = 50_000_000;
const MAX_TOKENS_TOTAL = 2_000_000_000;
const MAX_FILE_BYTES = 40 * 1024 * 1024;

type Bucket = {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
};

type DayBook = Map<string, { tokens: number; costUsd: number; waterMl: number }>;

type SourceTally = {
  priced: Bucket;
  unpriced: Bucket;
  loggedCost: number;
  estimatedCost: number;
  files: number;
  byModel: Map<string, { tokens: number; cost: number }>;
  days: DayBook;
  note?: string;
  basisOverride?: AiSourceBreakdown["basis"];
};

function newBucket(): Bucket {
  return { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
}

function newDayBook(): DayBook {
  return new Map();
}

function newTally(): SourceTally {
  return {
    priced: newBucket(),
    unpriced: newBucket(),
    loggedCost: 0,
    estimatedCost: 0,
    files: 0,
    byModel: new Map(),
    days: newDayBook(),
  };
}

function addTo(b: Bucket, u: Partial<Bucket>) {
  b.input += u.input || 0;
  b.output += u.output || 0;
  b.cacheRead += u.cacheRead || 0;
  b.cacheWrite += u.cacheWrite || 0;
}

function tokensOf(b: Bucket) {
  return b.input + b.output + b.cacheRead + b.cacheWrite;
}

function waterMl(b: Bucket): number {
  return (
    (b.input + b.output + b.cacheWrite) * WATER_ML_PER_TOKEN +
    b.cacheRead * WATER_ML_PER_TOKEN * WATER_CACHE_READ_MULT
  );
}

function localDate(ts: unknown): string | null {
  if (ts == null) return null;
  let d: Date;
  if (typeof ts === "number") {
    d = new Date(ts > 1e12 ? ts : ts * 1000);
  } else if (typeof ts === "string") {
    d = new Date(ts);
  } else {
    return null;
  }
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDay(
  book: DayBook,
  date: string | null,
  entry: Bucket & { cost: number }
) {
  if (!date) return;
  const tokens = tokensOf(entry);
  const ml = waterMl(entry);
  if (tokens <= 0 && entry.cost <= 0) return;
  const prev = book.get(date) || { tokens: 0, costUsd: 0, waterMl: 0 };
  prev.tokens += tokens;
  prev.costUsd += entry.cost;
  prev.waterMl += ml;
  book.set(date, prev);
}

function flattenDays(book: DayBook): AiDaily[] {
  return [...book.entries()]
    .map(([date, v]) => ({
      date,
      tokens: Math.floor(v.tokens),
      costUsd: Math.round(v.costUsd * 100) / 100,
      waterLiters: Math.round((v.waterMl / 1000) * 1000) / 1000,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function mergeDayBooks(...books: DayBook[]): DayBook {
  const out = newDayBook();
  for (const book of books) {
    for (const [date, v] of book) {
      const prev = out.get(date) || { tokens: 0, costUsd: 0, waterMl: 0 };
      prev.tokens += v.tokens;
      prev.costUsd += v.costUsd;
      prev.waterMl += v.waterMl;
      out.set(date, prev);
    }
  }
  return out;
}

function home(...parts: string[]) {
  return path.join(os.homedir(), ...parts);
}

function appData(...parts: string[]) {
  if (process.platform === "win32") {
    return path.join(
      process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"),
      ...parts
    );
  }
  if (process.platform === "darwin") {
    return path.join(os.homedir(), "Library", "Application Support", ...parts);
  }
  return path.join(os.homedir(), ".config", ...parts);
}

function exists(p: string) {
  try {
    return fs.existsSync(p);
  } catch {
    return false;
  }
}

function existing(paths: string[]): string[] {
  return paths.filter(exists);
}

function* walkFiles(
  root: string,
  exts: string[],
  maxFiles = 40_000
): Generator<string> {
  if (!exists(root)) return;
  const stack = [root];
  let n = 0;
  while (stack.length && n < maxFiles) {
    const dir = stack.pop()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (
          e.name === "node_modules" ||
          e.name === ".git" ||
          e.name === "Cache" ||
          e.name === "GPUCache" ||
          e.name === "Code Cache"
        ) {
          continue;
        }
        stack.push(full);
      } else if (e.isFile()) {
        const lower = e.name.toLowerCase();
        if (exts.some((x) => lower.endsWith(x))) {
          n += 1;
          yield full;
        }
      }
    }
  }
}

function readTextCapped(file: string): string | null {
  try {
    const st = fs.statSync(file);
    if (st.size === 0 || st.size > MAX_FILE_BYTES) return null;
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function readUsage(
  obj: unknown
): (Bucket & { cost: number; model: string | null }) | null {
  if (!obj || typeof obj !== "object") return null;
  const u = obj as Record<string, unknown>;
  // Gemini usageMetadata
  const input = num(
    u.input_tokens ??
      u.inputTokens ??
      u.prompt_tokens ??
      u.promptTokens ??
      u.promptTokenCount
  );
  const output = num(
    u.output_tokens ??
      u.outputTokens ??
      u.completion_tokens ??
      u.completionTokens ??
      u.candidatesTokenCount
  );
  const cacheRead = num(
    u.cache_read_input_tokens ??
      u.cacheReadInputTokens ??
      u.cached_input_tokens ??
      u.cachedContentTokenCount
  );
  const cacheWrite = num(
    u.cache_creation_input_tokens ?? u.cacheCreationInputTokens
  );
  const cost = num(
    u.costUSD ?? u.cost_usd ?? u.total_cost_usd ?? u.totalCostUsd ?? u.cost
  );
  const model =
    typeof u.model === "string"
      ? u.model
      : typeof u.modelName === "string"
        ? u.modelName
        : null;
  if (!input && !output && !cacheRead && !cacheWrite && !cost) return null;
  return { input, output, cacheRead, cacheWrite, cost, model };
}

function commit(
  tally: SourceTally,
  entry: Bucket & { cost: number; model?: string | null; date?: string | null }
) {
  const tokens =
    entry.input + entry.output + entry.cacheRead + entry.cacheWrite;
  let pricedCost = 0;
  if (entry.cost > 0) {
    addTo(tally.priced, entry);
    tally.loggedCost += entry.cost;
    pricedCost = entry.cost;
  } else {
    addTo(tally.unpriced, entry);
    const est = estimateCostUsd(entry.model, entry);
    tally.estimatedCost += est;
    pricedCost = est;
    if (entry.model) {
      const prev = tally.byModel.get(entry.model) || { tokens: 0, cost: 0 };
      prev.tokens += tokens;
      prev.cost += est;
      tally.byModel.set(entry.model, prev);
    }
  }
  if (entry.model && entry.cost > 0) {
    const prev = tally.byModel.get(entry.model) || { tokens: 0, cost: 0 };
    prev.tokens += tokens;
    prev.cost += entry.cost;
    tally.byModel.set(entry.model, prev);
  }
  addDay(tally.days, entry.date ?? null, {
    input: entry.input,
    output: entry.output,
    cacheRead: entry.cacheRead,
    cacheWrite: entry.cacheWrite,
    cost: pricedCost,
  });
}

function scanClaude(roots: string[], onFile?: OnFile): SourceTally {
  const tally = newTally();
  const seen = new Set<string>();

  for (const root of roots) {
    for (const file of walkFiles(root, [".jsonl"])) {
      const text = readTextCapped(file);
      if (text == null) continue;
      tally.files += 1;

      for (const line of text.split("\n")) {
        if (line.length < 8) continue;
        let row: Record<string, unknown>;
        try {
          row = JSON.parse(line);
        } catch {
          continue;
        }
        const message = row.message as Record<string, unknown> | undefined;
        const usage = readUsage(message?.usage ?? row.usage);
        if (!usage) continue;

        const id = String(message?.id ?? row.uuid ?? "");
        const req = String(row.requestId ?? row.request_id ?? "");
        if (id || req) {
          const key = `${id}:${req}`;
          if (seen.has(key)) continue;
          seen.add(key);
        }

        const model =
          (typeof message?.model === "string" && message.model) ||
          (typeof row.model === "string" && row.model) ||
          usage.model;
        const logged = num(row.costUSD ?? row.cost_usd);
        const date = localDate(
          row.timestamp ?? row.timestampMs ?? row.ts ?? message?.timestamp
        );
        commit(tally, {
          ...usage,
          cost: usage.cost || logged,
          model,
          date,
        });
      }

      onFile?.(path.basename(file), tally);
    }
  }
  return tally;
}

function scanCodex(roots: string[], onFile?: OnFile): SourceTally {
  const tally = newTally();

  for (const root of roots) {
    for (const file of walkFiles(root, [".jsonl"])) {
      const text = readTextCapped(file);
      if (text == null) continue;
      tally.files += 1;

      const runningMax = newBucket();
      const incremental = newBucket();
      let sawCumulative = false;
      let loggedCost = 0;
      let model: string | null = null;

      for (const line of text.split("\n")) {
        if (line.length < 8) continue;
        let row: Record<string, unknown>;
        try {
          row = JSON.parse(line);
        } catch {
          continue;
        }
        const payload = (row.payload || row) as Record<string, unknown>;
        const info = (payload.info || payload) as Record<string, unknown>;
        if (typeof payload.model === "string") model = payload.model;
        if (typeof info.model === "string") model = info.model;

        const cumulative = readUsage(info.total_token_usage);
        if (cumulative) {
          sawCumulative = true;
          runningMax.input = Math.max(runningMax.input, cumulative.input);
          runningMax.output = Math.max(runningMax.output, cumulative.output);
          runningMax.cacheRead = Math.max(
            runningMax.cacheRead,
            cumulative.cacheRead
          );
          runningMax.cacheWrite = Math.max(
            runningMax.cacheWrite,
            cumulative.cacheWrite
          );
          loggedCost = Math.max(loggedCost, cumulative.cost);
          continue;
        }

        const last = readUsage(
          info.last_token_usage ?? payload.usage ?? row.usage
        );
        if (last) {
          addTo(incremental, last);
          loggedCost += last.cost;
          if (last.model) model = last.model;
        }
      }

      const fileBucket = sawCumulative ? runningMax : incremental;
      if (tokensOf(fileBucket) > MAX_TOKENS_PER_FILE) continue;

      commit(tally, { ...fileBucket, cost: loggedCost, model });
      onFile?.(path.basename(file), tally);
    }
  }
  return tally;
}

function scanGeneric(roots: string[], onFile?: OnFile): SourceTally {
  const tally = newTally();
  const seen = new Set<string>();

  const absorb = (node: unknown, depth: number) => {
    if (!node || depth > 6) return;
    if (Array.isArray(node)) {
      for (const item of node.slice(0, 4000)) absorb(item, depth + 1);
      return;
    }
    if (typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    const usage = readUsage(
      o.usage ?? o.tokens ?? o.tokenCount ?? o.usageMetadata ?? o.token_usage
    );
    if (usage) {
      const id = String(o.id ?? o.uuid ?? o.messageId ?? o.sessionId ?? "");
      if (id) {
        if (seen.has(id)) return;
        seen.add(id);
      }
      const model =
        (typeof o.model === "string" && o.model) ||
        (typeof o.modelName === "string" && o.modelName) ||
        usage.model;
      commit(tally, { ...usage, model });
      return;
    }
    for (const v of Object.values(o)) absorb(v, depth + 1);
  };

  for (const root of roots) {
    for (const file of walkFiles(root, [".jsonl", ".json"])) {
      // skip giant browser profiles under antigravity
      if (file.includes("browser-profile") || file.includes("GPUCache")) continue;
      const text = readTextCapped(file);
      if (text == null) continue;
      tally.files += 1;

      if (file.endsWith(".jsonl")) {
        for (const line of text.split("\n")) {
          if (line.length < 8) continue;
          try {
            absorb(JSON.parse(line), 0);
          } catch {
            /* skip */
          }
        }
      } else {
        try {
          absorb(JSON.parse(text), 0);
        } catch {
          /* skip */
        }
      }

      onFile?.(path.basename(file), tally);
    }
  }
  return tally;
}

/**
 * Cline / Roo Code: each finished provider call is an api_req_started row in
 * tasks/<id>/ui_messages.json with tokensIn/Out/cacheWrites/cacheReads/cost
 * (updated in place when the request finishes).
 */
function scanVscodeUiMessages(roots: string[], onFile?: OnFile): SourceTally {
  const tally = newTally();
  for (const root of roots) {
    const tasksDir = path.join(root, "tasks");
    if (!exists(tasksDir)) continue;
    for (const file of walkFiles(tasksDir, ["ui_messages.json"])) {
      const text = readTextCapped(file);
      if (text == null) continue;
      let messages: unknown[];
      try {
        const parsed = JSON.parse(text);
        messages = Array.isArray(parsed) ? parsed : [];
      } catch {
        continue;
      }
      tally.files += 1;
      for (const raw of messages) {
        if (!raw || typeof raw !== "object") continue;
        const msg = raw as Record<string, unknown>;
        if (msg.say !== "api_req_started") continue;
        let payload: Record<string, unknown> | null = null;
        if (typeof msg.text === "string") {
          try {
            payload = JSON.parse(msg.text) as Record<string, unknown>;
          } catch {
            continue;
          }
        } else if (msg.text && typeof msg.text === "object") {
          payload = msg.text as Record<string, unknown>;
        }
        if (!payload) continue;
        const input = num(payload.tokensIn);
        const output = num(payload.tokensOut);
        const cacheWrite = num(payload.cacheWrites);
        const cacheRead = num(payload.cacheReads);
        if (input + output + cacheWrite + cacheRead === 0) continue;
        const modelInfo = msg.modelInfo as Record<string, unknown> | undefined;
        const model =
          (modelInfo && typeof modelInfo.modelId === "string"
            ? modelInfo.modelId
            : null) ||
          (typeof payload.model === "string" ? payload.model : null);
        commit(tally, {
          input,
          output,
          cacheRead,
          cacheWrite,
          cost: num(payload.cost),
          model,
          date: localDate(msg.ts),
        });
      }
      onFile?.(path.basename(path.dirname(file)), tally);
    }
  }
  return tally;
}

function claudeRoots(): string[] {
  const extra = process.env.CLAUDE_CONFIG_DIR
    ? process.env.CLAUDE_CONFIG_DIR.split(",").map((p) =>
        path.join(p.trim().replace(/^~/, os.homedir()), "projects")
      )
    : [];
  return existing([
    home(".claude", "projects"),
    home(".config", "claude", "projects"),
    ...extra,
  ]);
}

function vscodeExtensionRoots(ids: string[]): string[] {
  const bases = [
    appData("Code", "User", "globalStorage"),
    appData("Code - Insiders", "User", "globalStorage"),
    appData("Cursor", "User", "globalStorage"),
    appData("Windsurf", "User", "globalStorage"),
    appData("VSCodium", "User", "globalStorage"),
  ];
  const out: string[] = [];
  for (const base of bases) {
    for (const id of ids) {
      const p = path.join(base, id);
      if (exists(p)) out.push(p);
    }
  }
  return out;
}
/**
 * Reads local AI coding-agent session logs only. Prompts and code never leave
 * the machine - just token counts, logged/estimated cost, and derived water.
 * Cursor is read via the local desktop session token + Cursor dashboard API
 * (same unofficial endpoint the Cursor UI uses).
 */
export async function scanAiUsage(
  onProgress?: (p: AiScanProgress) => void
): Promise<AiUsageResult> {
  const sources: {
    name: string;
    roots: string[];
    scan: (roots: string[], onFile?: OnFile) => SourceTally;
  }[] = [
    { name: "Claude Code", roots: claudeRoots(), scan: scanClaude },
    {
      name: "Codex",
      roots: existing([
        home(".codex", "sessions"),
        home(".codex", "archived_sessions"),
      ]),
      scan: scanCodex,
    },
    {
      name: "Gemini CLI",
      roots: existing([
        ...(process.env.GEMINI_CLI_HOME
          ? [path.join(process.env.GEMINI_CLI_HOME, "tmp")]
          : []),
        home(".gemini", "tmp"),
        home(".gemini", "antigravity", "conversations"),
        home(".gemini", "antigravity", "brain"),
      ]),
      scan: scanGeneric,
    },
    {
      name: "Antigravity",
      roots: existing([
        home(".gemini", "tmp", "antigravity"),
        home(".gemini", "antigravity", "conversations"),
      ]),
      scan: scanGeneric,
    },
    {
      name: "Copilot",
      roots: existing([
        home(".copilot", "otel"),
        home(".copilot"),
        ...vscodeExtensionRoots(["github.copilot-chat"]),
      ]),
      scan: scanGeneric,
    },
    {
      name: "OpenCode",
      roots: existing([
        home(".local", "share", "opencode"),
        home(".opencode"),
        home(".config", "opencode"),
      ]),
      scan: scanGeneric,
    },
    {
      name: "OpenClaw",
      roots: existing([
        home(".openclaw", "agents"),
        home(".openclaw"),
        home(".clawdbot"),
      ]),
      scan: scanGeneric,
    },
    {
      name: "Windsurf",
      roots: existing([
        home(".codeium"),
        appData("Windsurf", "User", "globalStorage"),
        home(".windsurf"),
      ]),
      scan: scanGeneric,
    },
    {
      name: "Cline",
      roots: vscodeExtensionRoots(["saoudrizwan.claude-dev"]),
      scan: scanVscodeUiMessages,
    },
    {
      name: "Roo Code",
      roots: vscodeExtensionRoots([
        "rooveterinaryinc.roo-cline",
        "roocode.roo-code",
      ]),
      scan: scanVscodeUiMessages,
    },
    {
      name: "Continue",
      roots: existing([
        home(".continue"),
        ...vscodeExtensionRoots(["continue.continue"]),
      ]),
      scan: scanGeneric,
    },
    {
      name: "Aider",
      roots: existing([home(".aider"), home(".local", "share", "aider")]),
      scan: scanGeneric,
    },
    {
      name: "Kiro",
      roots: existing([home(".kiro"), appData("Kiro")]),
      scan: scanGeneric,
    },
    {
      name: "Goose",
      roots: existing([home(".config", "goose"), home(".goose")]),
      scan: scanGeneric,
    },
    {
      name: "Pi Agent",
      roots: existing([
        home(".pi", "agent", "sessions"),
        home(".omp", "agent", "sessions"),
      ]),
      scan: scanGeneric,
    },
    {
      name: "Droid",
      roots: existing([home(".droid", "sessions"), home(".droid")]),
      scan: scanGeneric,
    },
    {
      name: "Kimi Code",
      roots: existing([home(".kimi-code", "sessions"), home(".kimi")]),
      scan: scanGeneric,
    },
    {
      name: "Hermes",
      roots: existing([home(".hermes")]),
      scan: scanGeneric,
    },
    {
      name: "Zed",
      roots: existing([
        home(".config", "zed"),
        appData("Zed"),
        home("Library", "Application Support", "Zed"),
      ]),
      scan: scanGeneric,
    },
    {
      name: "Warp",
      roots: existing([appData("Warp", "Warp", "data"), home(".warp")]),
      scan: scanGeneric,
    },
    {
      name: "Amazon Q",
      roots: existing([home(".aws", "amazonq"), home(".amazon-q")]),
      scan: scanGeneric,
    },
    {
      name: "CodeBuddy",
      roots: existing([home(".codebuddy", "projects")]),
      scan: scanGeneric,
    },
    {
      name: "Grok Build",
      roots: existing([home(".grok", "sessions"), home(".grok")]),
      scan: scanGeneric,
    },
  ];

  const active = sources.filter((s) => s.roots.length);
  const detected = active.map((s) => s.name);
  const bySource: AiSourceBreakdown[] = [];
  const notes: string[] = [];
  const dayBooks: DayBook[] = [];

  let tokens = 0;
  let costUsd = 0;
  let ml = 0;

  for (let i = 0; i < active.length; i++) {
    const src = active[i];
    onProgress?.({
      source: src.name,
      ratio: i / Math.max(active.length + 1, 1),
      tokens,
      costUsd,
      waterLiters: ml / 1000,
    });

    let tally: SourceTally;
    try {
      tally = src.scan(src.roots, (file, live) => {
        const liveMl = waterMl(live.priced) + waterMl(live.unpriced);
        const liveCost = live.loggedCost + live.estimatedCost;
        onProgress?.({
          source: src.name,
          file,
          ratio: (i + 0.85) / Math.max(active.length + 1, 1),
          tokens: tokens + tokensOf(live.priced) + tokensOf(live.unpriced),
          costUsd: costUsd + liveCost,
          waterLiters: (ml + liveMl) / 1000,
        });
      });
    } catch {
      notes.push(`${src.name}: unreadable logs, skipped`);
      continue;
    }

    const srcTokens = tokensOf(tally.priced) + tokensOf(tally.unpriced);
    const srcCost = tally.loggedCost + tally.estimatedCost;
    const srcMl = waterMl(tally.priced) + waterMl(tally.unpriced);
    dayBooks.push(tally.days);

    if (srcTokens <= 0 && srcCost <= 0) {
      if (tally.note || tally.basisOverride === "subscription") {
        bySource.push({
          source: src.name,
          tokens: 0,
          costUsd: 0,
          waterLiters: 0,
          sessions: tally.files,
          basis: tally.basisOverride || "none",
          note: tally.note,
        });
      }
      continue;
    }

    const basis: AiSourceBreakdown["basis"] =
      tally.basisOverride ||
      (tally.loggedCost > 0 && tally.estimatedCost > 0
        ? "mixed"
        : tally.loggedCost > 0
          ? "logged-cost"
          : srcTokens > 0
            ? "list-price"
            : "none");

    const models = [...tally.byModel.entries()]
      .map(([model, v]) => ({
        model,
        tokens: v.tokens,
        costUsd: Math.round(v.cost * 100) / 100,
      }))
      .sort((a, b) => b.tokens - a.tokens)
      .slice(0, 12);

    bySource.push({
      source: src.name,
      tokens: srcTokens,
      costUsd: Math.round(srcCost * 100) / 100,
      waterLiters: Math.round((srcMl / 1000) * 1000) / 1000,
      sessions: tally.files,
      basis,
      models: models.length ? models : undefined,
      note: tally.note,
    });

    tokens += srcTokens;
    costUsd += srcCost;
    ml += srcMl;
  }

  onProgress?.({
    source: "Cursor",
    ratio: active.length / Math.max(active.length + 1, 1),
    tokens,
    costUsd,
    waterLiters: ml / 1000,
  });
  const cursor = await collectCursorUsage();
  if (cursor.found || cursor.tokens > 0 || cursor.note) {
    detected.push("Cursor");
  }
  if (cursor.tokens > 0 || cursor.costUsd > 0) {
    const cursorMl =
      (cursor.input + cursor.output + cursor.cacheWrite) * WATER_ML_PER_TOKEN +
      cursor.cacheRead * WATER_ML_PER_TOKEN * WATER_CACHE_READ_MULT;
    bySource.push({
      source: "Cursor",
      tokens: cursor.tokens,
      costUsd: cursor.costUsd,
      waterLiters: Math.round((cursorMl / 1000) * 1000) / 1000,
      sessions: cursor.sessions,
      basis: "logged-cost",
      models: cursor.byModel.length ? cursor.byModel : undefined,
      note: cursor.note,
    });
    tokens += cursor.tokens;
    costUsd += cursor.costUsd;
    ml += cursorMl;
    const cursorDays = newDayBook();
    for (const d of cursor.byDay) {
      cursorDays.set(d.date, {
        tokens: d.tokens,
        costUsd: d.costUsd,
        waterMl: d.tokens * WATER_ML_PER_TOKEN,
      });
    }
    dayBooks.push(cursorDays);
  } else if (cursor.found || cursor.note) {
    bySource.push({
      source: "Cursor",
      tokens: 0,
      costUsd: 0,
      waterLiters: 0,
      sessions: cursor.sessions,
      basis: "none",
      note: cursor.note,
    });
    if (cursor.note) notes.push(cursor.note);
  }

  onProgress?.({
    source: "done",
    ratio: 1,
    tokens,
    costUsd,
    waterLiters: ml / 1000,
  });

  if (tokens > MAX_TOKENS_TOTAL) {
    notes.push("Token total above plausibility cap - clamped.");
    const scale = MAX_TOKENS_TOTAL / tokens;
    tokens = MAX_TOKENS_TOTAL;
    costUsd *= scale;
    ml *= scale;
  }

  if (!active.length && !cursor.found) {
    notes.push(
      "No AI coding tool logs found under the usual home paths. Install Claude/Codex/Cursor/etc and chat once, then re-run."
    );
  }

  const daily = flattenDays(mergeDayBooks(...dayBooks));

  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify({
        tokens,
        cost: Math.round(costUsd * 100) / 100,
        sources: bySource.map((s) => `${s.source}:${s.sessions}`),
        days: daily.length,
      })
    )
    .digest("hex")
    .slice(0, 16);

  return {
    tokens,
    costUsd: Math.round(costUsd * 100) / 100,
    waterMl: Math.round(ml * 100) / 100,
    waterLiters: Math.round((ml / 1000) * 1000) / 1000,
    bySource: bySource.sort((a, b) => b.tokens - a.tokens),
    daily,
    method: `local-logs;model-price;codex-max;cursor-dashboard;cline-ui;${WATER_ML_PER_TOKEN}ml/tok;fp=${fingerprint}`,
    notes,
    detected: [...new Set(detected)],
  };
}
