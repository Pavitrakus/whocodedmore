/**
 * Public GitHub language totals via API (no clone / no download).
 * Uses an auth token when available — unauth hits 60/hr and looks like “0 repos”.
 */
import { spawnSync } from "node:child_process";
import { estimateLinesFromBytes, type LanguageCounts } from "./count.js";
import { renderBar } from "./progress.js";

type GhRepo = {
  name: string;
  fork?: boolean;
  private?: boolean;
  full_name?: string;
  owner?: { login?: string };
};

export type GithubCountResult = {
  languages: LanguageCounts;
  total_lines: number;
  repos: number;
  handle: string;
  auth: "token" | "none";
};

/** Prefer env, then `gh auth token`, then saved provider token from login. */
export function resolveGithubToken(saved?: string | null): string | null {
  const env =
    process.env.GITHUB_TOKEN?.trim() ||
    process.env.GH_TOKEN?.trim() ||
    process.env.GH_ENTERPRISE_TOKEN?.trim();
  if (env) return env;
  if (saved?.trim()) return saved.trim();
  try {
    const res = spawnSync("gh", ["auth", "token"], {
      encoding: "utf8",
      timeout: 8_000,
      windowsHide: true,
    });
    const tok = res.stdout?.trim();
    if (res.status === 0 && tok && !tok.includes(" ")) return tok;
  } catch {
    /* gh missing */
  }
  return null;
}

async function ghFetch(
  url: string,
  headers: Record<string, string>
): Promise<{ ok: true; json: unknown; status: number } | { ok: false; status: number; message: string }> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(25_000) });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-json */
  }
  if (!res.ok) {
    let msg = `GitHub HTTP ${res.status}`;
    if (json && typeof json === "object" && json !== null && "message" in json) {
      const m = (json as { message?: unknown }).message;
      if (typeof m === "string" && m.trim()) msg = m;
    }
    return { ok: false, status: res.status, message: msg };
  }
  return { ok: true, json, status: res.status };
}

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "whocodedmore-cli",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function countGitHubLanguages(
  handle: string,
  token?: string | null
): Promise<GithubCountResult> {
  const tok = token?.trim() || null;
  const headers = authHeaders(tok);
  const repos: GhRepo[] = [];
  let resolvedHandle = handle;

  // With a token: list the authenticated user's owned public repos (authoritative).
  // Without: public user listing (needs remaining unauth quota).
  if (tok) {
    const me = await ghFetch("https://api.github.com/user", headers);
    if (me.ok && me.json && typeof me.json === "object") {
      const login = (me.json as { login?: string }).login;
      if (login) resolvedHandle = login;
    } else if (!me.ok && me.status === 401) {
      throw new Error(
        "GitHub token rejected. Run `gh auth login` or set GITHUB_TOKEN."
      );
    }

    let page = 1;
    while (page <= 20) {
      const url = `https://api.github.com/user/repos?per_page=100&page=${page}&affiliation=owner&visibility=public&sort=updated`;
      const batch = await ghFetch(url, headers);
      if (!batch.ok) {
        throw new Error(
          batch.status === 403
            ? `GitHub rate limit / forbidden: ${batch.message}`
            : batch.message
        );
      }
      const list = Array.isArray(batch.json) ? (batch.json as GhRepo[]) : [];
      if (!list.length) break;
      for (const r of list) {
        if (r.fork) continue;
        if (r.private) continue;
        repos.push(r);
      }
      if (list.length < 100) break;
      page += 1;
    }
  } else {
    let page = 1;
    while (page <= 10) {
      const url = `https://api.github.com/users/${encodeURIComponent(handle)}/repos?per_page=100&page=${page}&type=owner&sort=updated`;
      const batch = await ghFetch(url, headers);
      if (!batch.ok) {
        if (batch.status === 403 || batch.status === 429) {
          throw new Error(
            `GitHub rate-limited (anonymous). Fix: run \`gh auth login\`, or set GITHUB_TOKEN, then re-run.`
          );
        }
        if (batch.status === 404) {
          throw new Error(`GitHub user @${handle} not found.`);
        }
        throw new Error(batch.message);
      }
      const list = Array.isArray(batch.json) ? (batch.json as GhRepo[]) : [];
      if (!list.length) break;
      for (const r of list) {
        if (r.fork) continue;
        repos.push(r);
      }
      if (list.length < 100) break;
      page += 1;
    }
  }

  const languages: LanguageCounts = {};
  const total = Math.max(repos.length, 1);
  const owner = resolvedHandle;

  for (let i = 0; i < repos.length; i++) {
    const repo = repos[i]!;
    const name = repo.name;
    const label = repo.full_name || `${owner}/${name}`;
    renderBar("github ", i, total, label);
    try {
      const res = await ghFetch(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/languages`,
        headers
      );
      if (!res.ok) {
        // one repo fail shouldn't kill the run
        renderBar("github ", i + 1, total, label);
        continue;
      }
      const langs = (res.json || {}) as Record<string, number>;
      for (const [lang, bytes] of Object.entries(langs)) {
        const lines = estimateLinesFromBytes(Number(bytes) || 0);
        languages[lang] = (languages[lang] || 0) + lines;
      }
    } catch {
      /* skip repo */
    }
    renderBar("github ", i + 1, total, label);
  }

  if (!repos.length) {
    renderBar("github ", 1, 1, `@${owner} · 0 public owned repos`);
  }

  const total_lines = Object.values(languages).reduce((a, b) => a + b, 0);
  return {
    languages,
    total_lines,
    repos: repos.length,
    handle: owner,
    auth: tok ? "token" : "none",
  };
}

export function mergeLanguages(
  a: LanguageCounts,
  b: LanguageCounts
): LanguageCounts {
  const out: LanguageCounts = { ...a };
  for (const [k, v] of Object.entries(b)) {
    out[k] = (out[k] || 0) + v;
  }
  return out;
}
