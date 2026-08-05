/**
 * Cursor usage via the local desktop session token + Cursor dashboard API.
 *
 * Cursor does not leave usable token ledgers in local JSON the way Claude/Codex
 * do. The desktop app caches an auth JWT in state.vscdb; the same unofficial
 * dashboard endpoint the Cursor UI uses (`get-filtered-usage-events`) returns
 * per-event token + cost. The JWT never leaves this machine except as a Cookie
 * on cursor.com - the same call the app already makes.
 *
 * Best-effort: any failure (Cursor not installed, not signed in, API change)
 * returns empty - never throws into the sync path.
 *
 * Technique used by the open-source whoburnedmore CLI (MIT).
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

export type CursorDay = {
  date: string; // YYYY-MM-DD local-ish from event timestamp
  tokens: number;
  costUsd: number;
};

export type CursorUsage = {
  tokens: number;
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  costUsd: number;
  sessions: number;
  byModel: { model: string; tokens: number; costUsd: number }[];
  byDay: CursorDay[];
  found: boolean;
  note?: string;
};

type CursorEvent = {
  timestamp?: string | number;
  model?: string;
  tokenUsage?: {
    inputTokens?: number;
    outputTokens?: number;
    cacheWriteTokens?: number;
    cacheReadTokens?: number;
    totalCents?: number;
  };
};

const EVENTS_URL =
  "https://cursor.com/api/dashboard/get-filtered-usage-events";

function num(n: unknown): number {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function cursorDbPath(): string | null {
  const home = os.homedir();
  const p =
    process.platform === "darwin"
      ? path.join(
          home,
          "Library",
          "Application Support",
          "Cursor",
          "User",
          "globalStorage",
          "state.vscdb"
        )
      : process.platform === "win32"
        ? path.join(
            process.env.APPDATA || path.join(home, "AppData", "Roaming"),
            "Cursor",
            "User",
            "globalStorage",
            "state.vscdb"
          )
        : path.join(
            process.env.XDG_CONFIG_HOME || path.join(home, ".config"),
            "Cursor",
            "User",
            "globalStorage",
            "state.vscdb"
          );
  return existsSync(p) ? p : null;
}

export function readCursorAccessToken(db: string): string | null {
  const require = createRequire(import.meta.url);
  try {
    const { DatabaseSync } = require("node:sqlite") as {
      DatabaseSync: new (
        p: string,
        o?: { readOnly?: boolean }
      ) => {
        prepare: (sql: string) => {
          get: (...a: unknown[]) => { value?: string } | undefined;
        };
        close?: () => void;
      };
    };
    const d = new DatabaseSync(db, { readOnly: true });
    const row = d
      .prepare("SELECT value FROM ItemTable WHERE key = ?")
      .get("cursorAuth/accessToken");
    d.close?.();
    if (row?.value) return String(row.value).replace(/^"|"$/g, "");
  } catch {
    /* fall through */
  }
  try {
    const res = spawnSync(
      "sqlite3",
      [db, "SELECT value FROM ItemTable WHERE key='cursorAuth/accessToken';"],
      { encoding: "utf8", timeout: 10_000 }
    );
    const out = res.stdout?.trim().replace(/^"|"$/g, "");
    if (res.status === 0 && out) return out;
  } catch {
    /* no sqlite3 */
  }
  return null;
}

/** Cookie form the Cursor web dashboard expects: `<sub>::<jwt>` */
export function cursorCookie(token: string): string | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const json = JSON.parse(
      Buffer.from(part, "base64url").toString("utf8")
    ) as { sub?: string };
    if (!json.sub) return null;
    return `WorkosCursorSessionToken=${encodeURIComponent(`${json.sub}::${token}`)}`;
  } catch {
    return null;
  }
}

export async function fetchCursorEvents(
  cookie: string,
  maxPages = 40,
  pageSize = 500
): Promise<CursorEvent[]> {
  const all: CursorEvent[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const res = await fetch(EVENTS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://cursor.com",
        Cookie: cookie,
      },
      body: JSON.stringify({ page, pageSize }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      throw new Error(`Cursor usage page ${page} failed (HTTP ${res.status})`);
    }
    const body = (await res.json()) as { usageEventsDisplay?: CursorEvent[] };
    const batch = body.usageEventsDisplay ?? [];
    all.push(...batch);
    if (batch.length < pageSize) break;
  }
  return all;
}

function eventDate(ts: string | number | undefined): string | null {
  if (ts == null) return null;
  const d = new Date(typeof ts === "number" ? ts : ts);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function mapCursorEvents(events: CursorEvent[]): Omit<
  CursorUsage,
  "found" | "note"
> {
  let input = 0;
  let output = 0;
  let cacheRead = 0;
  let cacheWrite = 0;
  let costUsd = 0;
  const byModel = new Map<string, { tokens: number; costUsd: number }>();
  const byDay = new Map<string, { tokens: number; costUsd: number }>();

  for (const e of events) {
    const tu = e.tokenUsage;
    if (!tu) continue;
    const i = num(tu.inputTokens);
    const o = num(tu.outputTokens);
    const cw = num(tu.cacheWriteTokens);
    const cr = num(tu.cacheReadTokens);
    const cost = Math.max(0, (Number(tu.totalCents) || 0) / 100);
    const total = i + o + cw + cr;
    if (total === 0 && cost === 0) continue;

    input += i;
    output += o;
    cacheWrite += cw;
    cacheRead += cr;
    costUsd += cost;

    const model = e.model || "cursor";
    const prev = byModel.get(model) || { tokens: 0, costUsd: 0 };
    prev.tokens += total;
    prev.costUsd += cost;
    byModel.set(model, prev);

    const date = eventDate(e.timestamp);
    if (date) {
      const day = byDay.get(date) || { tokens: 0, costUsd: 0 };
      day.tokens += total;
      day.costUsd += cost;
      byDay.set(date, day);
    }
  }

  return {
    tokens: input + output + cacheRead + cacheWrite,
    input,
    output,
    cacheRead,
    cacheWrite,
    costUsd: Math.round(costUsd * 100) / 100,
    sessions: events.length,
    byModel: [...byModel.entries()]
      .map(([model, v]) => ({
        model,
        tokens: v.tokens,
        costUsd: Math.round(v.costUsd * 100) / 100,
      }))
      .sort((a, b) => b.tokens - a.tokens)
      .slice(0, 12),
    byDay: [...byDay.entries()]
      .map(([date, v]) => ({
        date,
        tokens: v.tokens,
        costUsd: Math.round(v.costUsd * 100) / 100,
      }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/** Best-effort Cursor collection. Never throws. */
export async function collectCursorUsage(): Promise<CursorUsage> {
  try {
    const db = cursorDbPath();
    const empty = (): CursorUsage => ({
      tokens: 0,
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      costUsd: 0,
      sessions: 0,
      byModel: [],
      byDay: [],
      found: false,
    });
    if (!db) return empty();
    const token = readCursorAccessToken(db);
    const cookie = token ? cursorCookie(token) : null;
    if (!cookie) {
      return {
        ...empty(),
        found: true,
        note: "Cursor installed - sign in to the Cursor app so usage can be read",
      };
    }
    const events = await fetchCursorEvents(cookie);
    const mapped = mapCursorEvents(events);
    if (mapped.tokens <= 0 && mapped.costUsd <= 0) {
      return {
        ...mapped,
        found: true,
        note: "Cursor signed in - dashboard returned no billed events yet",
      };
    }
    return {
      ...mapped,
      found: true,
      note: "from Cursor dashboard API · cost from billed events",
    };
  } catch (e) {
    return {
      tokens: 0,
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      costUsd: 0,
      sessions: 0,
      byModel: [],
      byDay: [],
      found: false,
      note:
        e instanceof Error
          ? `Cursor API soft-fail: ${e.message}`
          : "Cursor API soft-fail",
    };
  }
}
