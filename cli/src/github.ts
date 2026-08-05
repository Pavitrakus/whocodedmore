/**
 * Optional GitHub language totals via API (no clone / no download).
 * Uses public repos for the signed-in handle.
 */
import { estimateLinesFromBytes, type LanguageCounts } from "./count.js";
import { renderBar } from "./progress.js";

type GhRepo = { name: string; fork: boolean; size: number };

export async function countGitHubLanguages(
  handle: string,
  token?: string
): Promise<{ languages: LanguageCounts; total_lines: number; repos: number }> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "whocodedmore-cli",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const repos: GhRepo[] = [];
  let page = 1;
  while (page <= 10) {
    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(handle)}/repos?per_page=100&page=${page}&type=owner&sort=updated`,
      { headers }
    );
    if (!res.ok) break;
    const batch = (await res.json()) as GhRepo[];
    if (!batch.length) break;
    repos.push(...batch.filter((r) => !r.fork));
    page += 1;
  }

  const languages: LanguageCounts = {};
  const total = Math.max(repos.length, 1);

  for (let i = 0; i < repos.length; i++) {
    const repo = repos[i];
    renderBar("github ", i, total, `@${handle}/${repo.name}`);
    try {
      const res = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(handle)}/${encodeURIComponent(repo.name)}/languages`,
        { headers }
      );
      if (!res.ok) continue;
      const langs = (await res.json()) as Record<string, number>;
      for (const [lang, bytes] of Object.entries(langs)) {
        const lines = estimateLinesFromBytes(bytes);
        languages[lang] = (languages[lang] || 0) + lines;
      }
    } catch {
      /* skip repo */
    }
    renderBar("github ", i + 1, total, `@${handle}/${repo.name}`);
  }

  if (!repos.length) renderBar("github ", 1, 1, "no public repos");

  const total_lines = Object.values(languages).reduce((a, b) => a + b, 0);
  return { languages, total_lines, repos: repos.length };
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
