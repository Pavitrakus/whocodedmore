import chalk from "chalk";
import boxen from "boxen";
import { COL } from "./progress.js";

export type CardData = {
  handle: string;
  total_lines: number;
  rank: number;
  total_devs: number;
  top_language: string | null;
  top_language_share: number;
  above: { handle: string; total_lines: number } | null;
  below: { handle: string; total_lines: number } | null;
  profile_url: string;
  ai_tokens?: number;
  ai_estimated_cost?: number;
  water_liters?: number;
};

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

function padLabel(label: string, width = 20) {
  return label.padEnd(width, " ");
}

function fmtWater(liters: number) {
  if (!liters || liters <= 0) return "-";
  if (liters < 1) return `${Math.round(liters * 1000)} ml`;
  if (liters < 1000) return `${liters.toFixed(2)} L`;
  if (liters < 1_000_000) return `${(liters / 1000).toFixed(2)} kL`;
  return `${(liters / 1_000_000).toFixed(2)} ML`;
}

export function printCard(data: CardData) {
  const mint = chalk.hex(COL.code);
  const water = chalk.hex(COL.water);
  const amber = chalk.hex(COL.tokens);
  const muted = chalk.hex("#A1A1AA");
  const white = chalk.white;

  const top =
    data.top_language != null
      ? `${data.top_language}${
          data.top_language_share ? ` (${data.top_language_share}%)` : ""
        }`
      : "-";

  const aboveLine = data.above
    ? `Just above you  →  @${data.above.handle.padEnd(12)} ${fmt(data.above.total_lines)}`
    : `Just above you  →  ${mint("you're #1")}`;

  const belowLine = data.below
    ? `Just below you  →  @${data.below.handle.padEnd(12)} ${fmt(data.below.total_lines)}`
    : `Just below you  →  end of board`;

  const tok = Number(data.ai_tokens) || 0;
  const spend = Number(data.ai_estimated_cost) || 0;
  const waterL = Number(data.water_liters) || 0;

  const body = [
    mint("  whocodedmore"),
    muted("  water · tokens · code"),
    "",
    `  ${padLabel("Total Lines")} : ${white(fmt(data.total_lines))}`,
    `  ${padLabel("Global Rank")} : ${mint(`#${data.rank}`)}${muted(` of ${fmt(data.total_devs)}`)}`,
    `  ${padLabel("Top Language")} : ${white(top)}`,
    `  ${padLabel("Tokens")} : ${amber(tok > 0 ? fmt(tok) : "-")}`,
    `  ${padLabel("Spend")} : ${amber(spend > 0 ? `$${spend.toFixed(2)}` : "-")}`,
    `  ${padLabel("Water")} : ${water(fmtWater(waterL))}`,
    "",
    `  ${muted(aboveLine)}`,
    `  ${muted(belowLine)}`,
    "",
    `  ${mint(data.profile_url)}`,
  ].join("\n");

  console.log(
    boxen(body, {
      padding: { top: 1, bottom: 1, left: 1, right: 1 },
      borderColor: COL.code,
      borderStyle: "single",
    })
  );
  console.log(muted("  Re-run anytime to refresh. Prompts never leave your machine."));
}

export function printLocalPreview(opts: {
  languages: Record<string, number>;
  total_lines: number;
  files: number;
  dirs: string[];
  skipped?: number;
  integrity?: string;
  ai?: {
    tokens: number;
    costUsd: number;
    waterLiters: number;
    waterMl: number;
    bySource: {
      source: string;
      tokens: number;
      costUsd: number;
      waterLiters?: number;
      basis?: string;
      models?: { model: string; tokens: number; costUsd: number }[];
    }[];
  };
}) {
  const mint = chalk.hex(COL.code);
  const water = chalk.hex(COL.water);
  const amber = chalk.hex(COL.tokens);
  const muted = chalk.hex("#A1A1AA");
  const sorted = Object.entries(opts.languages).sort((a, b) => b[1] - a[1]);

  console.log();
  console.log(mint("  local preview (nothing uploaded)"));
  console.log(muted(`  scanned: ${opts.dirs.join(", ")}`));
  console.log(
    muted(
      `  files: ${opts.files} · skipped: ${opts.skipped ?? 0}${
        opts.integrity ? ` · integrity ${opts.integrity}` : ""
      }`
    )
  );
  if (opts.ai) {
    console.log(
      `  ${water("water")} ${fmtWater(opts.ai.waterLiters)}   ${amber("tokens")} ${fmt(
        opts.ai.tokens
      )} · $${opts.ai.costUsd.toFixed(2)}`
    );
    for (const s of opts.ai.bySource.slice(0, 8)) {
      console.log(
        muted(
          `    · ${s.source.padEnd(13)} ${fmt(s.tokens).padStart(14)} · $${s.costUsd.toFixed(2)}${
            s.basis ? ` (${s.basis})` : ""
          }`
        )
      );
      if (s.models?.length) {
        for (const m of s.models.slice(0, 4)) {
          console.log(
            muted(
              `        ${m.model.slice(0, 36).padEnd(36)} ${fmt(m.tokens).padStart(12)} · $${m.costUsd.toFixed(2)}`
            )
          );
        }
      }
    }
  }
  console.log();
  for (const [lang, n] of sorted.slice(0, 12)) {
    const pct = opts.total_lines
      ? Math.round((n / opts.total_lines) * 100)
      : 0;
    console.log(
      `  ${lang.padEnd(14)} ${fmt(n).padStart(10)}   ${muted(`${pct}%`)}`
    );
  }
  console.log(muted("  ────────────────────────────────"));
  console.log(`  ${"total".padEnd(14)} ${mint(fmt(opts.total_lines).padStart(10))}`);
  console.log();
}
