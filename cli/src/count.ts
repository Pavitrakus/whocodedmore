import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

export type LanguageCounts = Record<string, number>;

export type CountProgress = {
  phase: "scan" | "count";
  current: number;
  total: number;
  file?: string;
  linesSoFar: number;
};

export type CountResult = {
  languages: LanguageCounts;
  total_lines: number;
  files: number;
  skipped: number;
  integrity: string;
  roots: string[];
  warnings: string[];
};

const EXT_LANG: Record<string, string> = {
  ".ts": "TypeScript",
  ".tsx": "TypeScript",
  ".js": "JavaScript",
  ".jsx": "JavaScript",
  ".mjs": "JavaScript",
  ".cjs": "JavaScript",
  ".py": "Python",
  ".go": "Go",
  ".rs": "Rust",
  ".java": "Java",
  ".kt": "Kotlin",
  ".kts": "Kotlin",
  ".c": "C",
  ".h": "C",
  ".cpp": "C++",
  ".cc": "C++",
  ".cxx": "C++",
  ".hpp": "C++",
  ".cs": "C#",
  ".rb": "Ruby",
  ".php": "PHP",
  ".swift": "Swift",
  ".scala": "Scala",
  ".r": "R",
  ".lua": "Lua",
  ".dart": "Dart",
  ".vue": "Vue",
  ".svelte": "Svelte",
};

const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "out",
  "coverage",
  "vendor",
  "__pycache__",
  ".venv",
  "venv",
  "target",
  ".turbo",
  ".cache",
  ".pnpm-store",
  "Pods",
  "DerivedData",
  ".gradle",
  ".idea",
  ".yarn",
  "bower_components",
  "site-packages",
  "deps",
  "third_party",
  "ThirdParty",
  "generated",
  "__generated__",
  ".terraform",
]);

const SKIP_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "composer.lock",
  "Cargo.lock",
  "Gemfile.lock",
]);

const MAX_FILE_BYTES = 400_000;
const MAX_CODE_LINES_PER_FILE = 8_000;
const MAX_TOTAL_LINES_HARD = 25_000_000;
/** Nested .git discovery — never walks the whole disk */
const DISCOVER_MAX_DEPTH = 5;
const DISCOVER_MAX_DIRS = 2_000;

function isCommentOrBlank(line: string, lang: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (lang === "Python" || lang === "Ruby" || lang === "R") {
    return t.startsWith("#");
  }
  if (lang === "Lua") return t.startsWith("--");
  if (t.startsWith("//") || t.startsWith("/*") || t.startsWith("*")) return true;
  if (lang === "HTML" || lang === "Vue" || lang === "Svelte") {
    return t.startsWith("<!--");
  }
  return false;
}

function looksMinifiedOrGenerated(file: string, content: string): boolean {
  const base = path.basename(file).toLowerCase();
  if (
    base.includes(".min.") ||
    base.endsWith(".min.js") ||
    base.endsWith(".bundle.js") ||
    base.includes(".generated.") ||
    base.endsWith(".pb.go") ||
    base.endsWith(".pb.ts") ||
    base.includes("lock") ||
    base.endsWith("-lock.json")
  ) {
    return true;
  }
  const lines = content.split(/\r?\n/);
  if (lines.some((l) => l.length > 5000)) return true;
  if (content.includes("\0")) return true;
  return false;
}

function hasGitDir(dir: string): boolean {
  try {
    const g = path.join(dir, ".git");
    const st = fs.statSync(g);
    return st.isDirectory() || st.isFile(); // file = git worktree pointer
  } catch {
    return false;
  }
}

/** Walk up looking only for a .git folder — the authenticity signal */
function findGitRoot(start: string): string | null {
  let cur = path.resolve(start);
  for (let i = 0; i < 16; i++) {
    if (hasGitDir(cur)) return cur;
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return null;
}

/**
 * Fast nested discovery of git projects under a folder. Skips heavy dirs,
 * caps depth and visited count — never a whole-drive crawl.
 */
export function discoverGitRoots(start: string): string[] {
  const abs = path.resolve(start);
  if (!fs.existsSync(abs)) return [];

  const self = findGitRoot(abs);
  // If we already are inside a git repo, just that root — don't recurse
  // into every nested submodule unless start ITSELF is the scan target
  // and equals the git root.
  if (self && self !== abs) {
    return [self];
  }
  if (self && self === abs) {
    return [self];
  }

  const found: string[] = [];
  const stack: { dir: string; depth: number }[] = [{ dir: abs, depth: 0 }];
  let visited = 0;

  while (stack.length && visited < DISCOVER_MAX_DIRS && found.length < 80) {
    const { dir, depth } = stack.pop()!;
    visited += 1;
    if (hasGitDir(dir)) {
      found.push(dir);
      continue; // don't walk into the repo internals for more discovery
    }
    if (depth >= DISCOVER_MAX_DEPTH) continue;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (!e.isDirectory()) continue;
      if (SKIP_DIRS.has(e.name) || e.name.startsWith(".")) continue;
      stack.push({ dir: path.join(dir, e.name), depth: depth + 1 });
    }
  }

  return found;
}

function walk(dir: string, out: string[], depth = 0) {
  if (depth > 24) return;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      walk(full, out, depth + 1);
    } else if (entry.isFile()) {
      if (SKIP_FILES.has(entry.name)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (EXT_LANG[ext]) out.push(full);
    }
  }
}

/**
 * Authentic LOC: only files inside a Git repository (.git present).
 * No home-folder crawl. No random non-git trees.
 */
export function countLines(
  dirs: string[],
  onProgress?: (p: CountProgress) => void
): CountResult {
  const languages: LanguageCounts = {};
  let files = 0;
  let skipped = 0;
  let linesSoFar = 0;
  const warnings: string[] = [];
  const roots = new Set<string>();
  const rejected: string[] = [];

  const list: string[] = [];
  for (const dir of dirs) {
    const abs = path.resolve(dir);
    if (!fs.existsSync(abs)) {
      warnings.push(`${abs} — path does not exist`);
      continue;
    }
    const stat = fs.statSync(abs);
    if (stat.isFile()) {
      const parentRoot = findGitRoot(path.dirname(abs));
      if (!parentRoot) {
        rejected.push(abs);
        continue;
      }
      roots.add(parentRoot);
      list.push(abs);
      continue;
    }

    const discovered = discoverGitRoots(abs);
    if (!discovered.length) {
      rejected.push(abs);
      continue;
    }
    for (const root of discovered) {
      roots.add(root);
      walk(root, list);
    }
  }

  if (rejected.length) {
    warnings.push(
      `Skipped ${rejected.length} path(s) without a .git folder. ` +
        `Only Git projects count. cd into a repo, or pass --dir path\\to\\repo (or a parent that contains git repos a few levels down).`
    );
  }

  const unique = [...new Set(list)];

  onProgress?.({
    phase: "scan",
    current: unique.length,
    total: unique.length,
    linesSoFar: 0,
  });

  const total = unique.length || 1;
  for (let i = 0; i < unique.length; i++) {
    const file = unique[i];
    const ext = path.extname(file).toLowerCase();
    const lang = EXT_LANG[ext];
    if (!lang) {
      skipped += 1;
      continue;
    }

    let st: fs.Stats;
    try {
      st = fs.statSync(file);
    } catch {
      skipped += 1;
      continue;
    }
    if (st.size > MAX_FILE_BYTES || st.size === 0) {
      skipped += 1;
      continue;
    }

    let content: string;
    try {
      content = fs.readFileSync(file, "utf8");
    } catch {
      skipped += 1;
      continue;
    }

    if (looksMinifiedOrGenerated(file, content)) {
      skipped += 1;
      continue;
    }

    files += 1;
    const rawLines = content.split(/\r?\n/);
    let code = 0;
    for (const line of rawLines) {
      if (!isCommentOrBlank(line, lang)) code += 1;
      if (code >= MAX_CODE_LINES_PER_FILE) break;
    }
    languages[lang] = (languages[lang] || 0) + code;
    linesSoFar += code;

    if (linesSoFar >= MAX_TOTAL_LINES_HARD) {
      warnings.push("Hit hard authenticity cap — stop scanning further.");
      break;
    }

    if (i % 3 === 0 || i === unique.length - 1) {
      onProgress?.({
        phase: "count",
        current: i + 1,
        total,
        file: path.basename(file),
        linesSoFar,
      });
    }
  }

  const total_lines = Object.values(languages).reduce((a, b) => a + b, 0);
  const integrity = createHash("sha256")
    .update(
      JSON.stringify({
        languages,
        files,
        skipped,
        roots: [...roots].sort(),
      })
    )
    .digest("hex")
    .slice(0, 24);

  return {
    languages,
    total_lines,
    files,
    skipped,
    integrity,
    roots: [...roots],
    warnings,
  };
}

/** ~40 bytes/line — GitHub language API returns bytes, not lines */
export function estimateLinesFromBytes(bytes: number): number {
  return Math.max(0, Math.round(bytes / 40));
}
