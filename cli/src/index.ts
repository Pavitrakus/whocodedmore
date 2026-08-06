#!/usr/bin/env node
/**
 * whocodedmore - authentic local LOC + AI usage (tokens/$#/water) → board.
 */
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import open from "open";
import { countLines } from "./count.js";
import { scanAiUsage } from "./ai-usage.js";
import { printCard, printLocalPreview } from "./card.js";
import { Bowl, printBowlLegend, COL } from "./progress.js";
import { countGitHubLanguages, mergeLanguages, resolveGithubToken } from "./github.js";
import {
  loadConfig,
  loadCredentials,
  saveConfig,
  saveCredentials,
  clearCredentials,
} from "./config.js";

const mint = chalk.hex(COL.code);
const water = chalk.hex(COL.water);
const amber = chalk.hex(COL.tokens);
const muted = chalk.hex("#A1A1AA");

function fmt(n: number) {
  const v = Number(n) || 0;
  if (!Number.isFinite(v) || v === 0) return "0";
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  const trim = (x: number) => {
    const s = x >= 100 ? x.toFixed(0) : x.toFixed(1);
    return s.replace(/\.0$/, "");
  };
  if (abs >= 1_000_000_000_000)
    return `${sign}${trim(abs / 1_000_000_000_000)}T`;
  if (abs >= 1_000_000_000) return `${sign}${trim(abs / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${sign}${trim(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}${trim(abs / 1_000)}K`;
  return sign + new Intl.NumberFormat("en-US").format(Math.round(abs));
}

function fmtWater(liters: number) {
  if (!liters || liters <= 0) return "-";
  if (liters < 1) return `${Math.round(liters * 1000)} ml`;
  if (liters < 1000) return `${liters.toFixed(2)} L`;
  if (liters < 1_000_000) return `${(liters / 1000).toFixed(2)} kL`;
  return `${(liters / 1_000_000).toFixed(2)} ML`;
}

function explainAuthError(status: number, raw: string, data: unknown): string {
  const asObj = data as {
    error?: string | { message?: string };
    protection?: { vercel_auth_enabled?: boolean };
  };
  if (status === 401 || asObj?.protection?.vercel_auth_enabled) {
    return "API blocked by Vercel Deployment Protection. Disable SSO on the project (or update CLI).";
  }
  if (typeof asObj?.error === "string") return asObj.error;
  if (asObj?.error && typeof asObj.error === "object" && asObj.error.message) {
    return asObj.error.message;
  }
  if (raw.includes("Protected deployment")) {
    return "API blocked by Vercel protection.";
  }
  return `Login failed (HTTP ${status})`;
}

async function ensureLogin(apiUrl: string, force = false) {
  const existing = loadCredentials();
  if (existing?.access_token && !force) return existing;

  const url = `${apiUrl}/cli/auth`;
  console.log(muted("Opening browser to sign in with GitHub…"));
  console.log(mint(url));
  try {
    await open(url);
  } catch {
    /* manual open */
  }

  const rl = createInterface({ input, output });
  const code = (await rl.question(chalk.white("Paste the code: ")))
    .trim()
    .toUpperCase();
  rl.close();

  if (!code) {
    console.error(chalk.red("No code entered."));
    process.exit(1);
  }

  const spinner = ora("Linking this machine…").start();
  try {
    const res = await fetch(`${apiUrl}/api/cli/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const raw = await res.text();
    let data: {
      access_token?: string;
      refresh_token?: string;
      handle?: string;
      error?: string;
    } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      spinner.fail(explainAuthError(res.status, raw, null));
      console.log(muted(`  API: ${apiUrl}/api/cli/exchange`));
      process.exit(1);
    }

    if (!res.ok || !data.access_token) {
      spinner.fail(explainAuthError(res.status, raw, data));
      console.log(muted("  Get a fresh code in the browser, then try again."));
      process.exit(1);
    }

    const creds = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      handle: data.handle,
    };
    saveCredentials(creds);
    spinner.succeed(
      mint(`Signed in${data.handle ? ` as @${data.handle}` : ""}`)
    );
    return creds;
  } catch (e) {
    spinner.fail(e instanceof Error ? e.message : "Login failed");
    process.exit(1);
  }
}

async function runSync(opts: {
  dir?: string[];
  dryRun?: boolean;
  local?: boolean;
  login?: boolean;
  github?: boolean;
  skipGithub?: boolean;
  skipAi?: boolean;
}) {
  const config = loadConfig();
  // Prefer explicit --dir, else the terminal's current folder.
  // Never silently walks the whole drive or home just because cwd has no project.
  const dirs = opts.dir?.length ? opts.dir : [process.cwd()];
  if (opts.dir?.length) saveConfig({ dirs: opts.dir });

  console.log(mint("whocodedmore") + muted(` · ${config.apiUrl}`));
  printBowlLegend();
  console.log();

  // ── 1. WATER + TOKENS from local AI agent logs (+ Cursor dashboard) ─
  let ai = {
    tokens: 0,
    costUsd: 0,
    waterLiters: 0,
    waterMl: 0,
    bySource: [] as {
      source: string;
      tokens: number;
      costUsd: number;
      waterLiters: number;
      sessions: number;
      basis: string;
      models?: { model: string; tokens: number; costUsd: number }[];
      note?: string;
    }[],
    daily: [] as {
      date: string;
      tokens: number;
      costUsd: number;
      waterLiters: number;
    }[],
    method: "skipped",
    notes: [] as string[],
    detected: [] as string[],
  };

  const bowl = new Bowl();
  let aiFailed = "";

  if (!opts.skipAi) {
    try {
      ai = await scanAiUsage((p) => {
        bowl.update({
          water: {
            ratio: p.ratio,
            value: fmtWater(p.waterLiters),
            note: p.source === "done" ? "verified rate" : p.source,
          },
          tokens: {
            ratio: p.ratio,
            value: `${fmt(p.tokens)} · $${p.costUsd.toFixed(2)}`,
            note: p.file || p.source,
          },
        });
      });
    } catch (e) {
      aiFailed = e instanceof Error ? e.message : "error";
    }
  }

  bowl.update(
    {
      water: {
        ratio: 1,
        value: fmtWater(ai.waterLiters),
        note: opts.skipAi ? "skipped" : "0.01 ml/tok · cache 0.1×",
      },
      tokens: {
        ratio: 1,
        value: `${fmt(ai.tokens)} · $${ai.costUsd.toFixed(2)}`,
        note: opts.skipAi
          ? "skipped"
          : ai.bySource.length
            ? ai.bySource.map((s) => s.source).join(", ")
            : "no agent logs found",
      },
    },
    true
  );

  // ── 2. CODE - authentic LOC ───────────────────────────────────────
  const local = countLines(dirs, (p) => {
    bowl.update({
      code:
        p.phase === "scan"
          ? { ratio: 0, value: "0 lines", note: `found ${p.total} files` }
          : {
              ratio: p.total > 0 ? p.current / p.total : 0,
              value: `${fmt(p.linesSoFar)} lines`,
              note: p.file || "",
            },
    });
  });

  bowl.update(
    {
      code: {
        ratio: 1,
        value: `${fmt(local.total_lines)} lines`,
        note: `${local.files} files · ${local.skipped} skipped`,
      },
    },
    true
  );
  bowl.finish();
  console.log();

  if (aiFailed) {
    console.log(chalk.yellow(`  AI scan soft-fail: ${aiFailed}`));
  }
  // Keep noise low: LiteLLM cache tip is fine; Antigravity is one line.
  const quietNotes = ai.notes
    .map((n) => n.replace(/^•\s*/, "").trim())
    .filter((n) => n.length > 0);
  const anti = quietNotes.find((n) => /antigravity/i.test(n));
  const otherNotes = quietNotes
    .filter((n) => !/antigravity/i.test(n))
    .slice(0, 2);
  for (const n of otherNotes) console.log(muted(`  · ${n}`));
  if (anti) {
    console.log(
      muted("  · Antigravity detected — usage encrypted / uncountable")
    );
  }
  for (const w of local.warnings.slice(0, 2)) console.log(muted(`  · ${w}`));
  if (ai.detected.length) {
    console.log(
      muted(
        `  tools  ${ai.detected.slice(0, 12).join(" · ")}${
          ai.detected.length > 12 ? "…" : ""
        }`
      )
    );
  }
  if (local.roots.length) {
    const short = (r: string) =>
      r
        .replace(process.env.USERPROFILE || "", "~")
        .replace(process.env.HOME || "", "~");
    const show = local.roots.slice(0, 4).map(short);
    const extra = local.roots.length - show.length;
    console.log(
      muted(
        `  git roots  ${show.join(" · ")}${
          extra > 0 ? ` · +${extra} more` : ""
        }`
      )
    );
  }

  if (
    local.total_lines === 0 &&
    local.warnings.some((w) => w.includes(".git"))
  ) {
    console.log();
    console.log(chalk.yellow("  No Git project found from the current folder."));
    console.log(
      muted("  Lines only count inside folders that contain a .git directory.")
    );
    console.log(
      muted(
        "  AI water/tokens still come from local agent logs - that part is independent."
      )
    );
    console.log();
    console.log(muted("  Fix:"));
    console.log(`  ${mint("cd")} into a git repo on D: then run again`);
    console.log(
      `  or  ${mint("npx whocodedmore@latest --dir D:\\\\path\\\\to\\\\repos")}`
    );
    console.log();
  }

  let languages = local.languages;
  let total_lines = local.total_lines;
  let githubNote = "";

  // Step 2 - optional fast GitHub language estimate (API, no clone)
  let wantGithub = Boolean(opts.github);
  if (
    !opts.github &&
    !opts.skipGithub &&
    !opts.dryRun &&
    !opts.local &&
    process.stdin.isTTY
  ) {
    console.log();
    console.log(
      muted(
        "  Step 2 · GitHub (fast, public repos via API - no clone, no whole-PC scan)"
      )
    );
    const rl = createInterface({ input, output });
    try {
      const ans = (
        await rl.question(
          chalk.white(
            "  Count public GitHub repos too? [y/N] "
          )
        )
      )
        .trim()
        .toLowerCase();
      wantGithub = ans === "y" || ans === "yes";
    } finally {
      rl.close();
    }
  }

  if (wantGithub) {
    let creds = loadCredentials();
    let handle = creds?.handle;
    if ((!handle || !creds?.access_token) && !opts.dryRun && !opts.local) {
      creds = await ensureLogin(config.apiUrl, Boolean(opts.login));
      handle = creds.handle;
    }
    if (!handle) {
      console.log(
        muted("  Skip GitHub — sign in first so we know your handle.")
      );
    } else {
      const ghToken = resolveGithubToken(creds?.github_token);
      if (!ghToken) {
        console.log(
          muted(
            "  Tip: run `gh auth login` once (or set GITHUB_TOKEN) so GitHub isn't rate-limited to 0."
          )
        );
      } else {
        console.log(muted("  GitHub auth  token ready"));
      }
      console.log(
        muted(`  GitHub API · @${handle} (public owned, no clone)…`)
      );
      try {
        const gh = await countGitHubLanguages(handle, ghToken);
        languages = mergeLanguages(languages, gh.languages);
        total_lines = Object.values(languages).reduce((a, b) => a + b, 0);
        githubNote = ` · github ~${fmt(gh.total_lines)} across ${gh.repos} public repos`;
        if (creds?.access_token) {
          saveCredentials({
            ...creds,
            handle: gh.handle.toLowerCase(),
            github_token: ghToken || creds.github_token,
          });
        }
        console.log(
          `  ${mint("✔")} github ~${fmt(gh.total_lines)} estimated · ${gh.repos} public repos · @${gh.handle}`
        );
      } catch (e) {
        console.log(
          chalk.red(
            `  github failed: ${e instanceof Error ? e.message : "error"}`
          )
        );
        console.log(
          muted(
            "  Fix: `gh auth login`  →  re-run  npx whocodedmore@latest --github"
          )
        );
      }
    }
  }

  console.log();
  console.log(
    muted("  mix") +
      `  ${water("water")} + ${amber("tokens")} + ${mint("code")}${githubNote}`
  );
  console.log();

  if (total_lines === 0 && ai.tokens === 0) {
    console.log(
      muted(
        "Nothing found. cd into a git/npm project, or run AI agents first so local logs exist."
      )
    );
    process.exit(0);
  }

  if (opts.dryRun || opts.local) {
    printLocalPreview({
      languages,
      total_lines,
      files: local.files,
      dirs,
      ai,
      skipped: local.skipped,
      integrity: local.integrity,
    });
    if (opts.dryRun) console.log(muted("Dry run - nothing uploaded."));
    return;
  }

  const creds = await ensureLogin(config.apiUrl, Boolean(opts.login));

  const syncSpinner = ora("Syncing numbers to the board…").start();
  try {
    const res = await fetch(`${config.apiUrl}/api/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${creds.access_token}`,
      },
      body: JSON.stringify({
        total_lines,
        languages,
        commit_count: 0,
        ai_tokens: ai.tokens,
        ai_estimated_cost: ai.costUsd,
        water_liters: ai.waterLiters,
        ai_daily: ai.daily,
        scan: {
          files: local.files,
          skipped: local.skipped,
          integrity: local.integrity,
          ai_method: ai.method,
          ai_sources: ai.bySource,
        },
      }),
    });
    const raw = await res.text();
    let data: Record<string, unknown> = {};
    try {
      data = JSON.parse(raw);
    } catch {
      syncSpinner.fail(explainAuthError(res.status, raw, null));
      process.exit(1);
    }
    if (!res.ok) {
      syncSpinner.fail(
        typeof data.error === "string"
          ? data.error
          : explainAuthError(res.status, raw, data)
      );
      if (res.status === 401) {
        clearCredentials();
        console.log(muted("Session expired. Re-run to sign in again."));
      }
      process.exit(1);
    }
    syncSpinner.stop();
    printCard({
      ...(data as Parameters<typeof printCard>[0]),
      ai_tokens: Number(data.ai_tokens ?? ai.tokens),
      ai_estimated_cost: Number(data.ai_estimated_cost ?? ai.costUsd),
      water_liters: Number(data.water_liters ?? ai.waterLiters),
    });
    if (typeof data.handle === "string") {
      saveCredentials({ ...creds, handle: data.handle });
    }
    try {
      if (typeof data.profile_url === "string") await open(data.profile_url);
    } catch {
      /* ignore */
    }
  } catch (e) {
    syncSpinner.fail(e instanceof Error ? e.message : "Sync failed");
    process.exit(1);
  }
}

const program = new Command();

program
  .name("whocodedmore")
  .description(
    "Authentic lines of code + AI tokens/cost/water from local agent logs. Numbers only leave your machine."
  )
  .version("0.4.2")
  .option("-d, --dir <paths...>", "directories to scan (default: current folder)")
  .option("--dry-run", "count and print - upload nothing")
  .option("--local", "same as --dry-run (offline preview)")
  .option("--github", "also estimate public GitHub repos via API (no clone)")
  .option("--skip-github", "never ask about GitHub language estimate")
  .option("--skip-ai", "skip scanning local AI agent usage logs")
  .option("--login", "force re-authentication")
  .action(async (opts) => {
    await runSync(opts);
  });

program
  .command("login")
  .description("Sign in with GitHub (usually automatic on first sync)")
  .action(async () => {
    const config = loadConfig();
    await ensureLogin(config.apiUrl, true);
  });

program
  .command("logout")
  .description("Clear saved credentials on this machine")
  .action(() => {
    clearCredentials();
    console.log(mint("Logged out."));
  });

program
  .command("whoami")
  .description("Show signed-in handle")
  .action(() => {
    const c = loadCredentials();
    if (!c?.handle && !c?.access_token) {
      console.log(muted("Not signed in. Run: npx whocodedmore"));
      process.exit(1);
    }
    console.log(c.handle ? `@${c.handle}` : "signed in (no handle yet)");
  });

program.parse();
