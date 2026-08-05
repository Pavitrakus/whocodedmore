import chalk from "chalk";

/** Bowl of three: water · tokens · code */
export const COL = {
  water: "#4DA3FF",
  /** amber for tokens + $ (legacy key `fire` kept for callers) */
  tokens: "#FF9F1C",
  fire: "#FF9F1C",
  code: "#3DFFB5",
  muted: "#6B6B6B",
};

const water = chalk.hex(COL.water);
const tokens = chalk.hex(COL.tokens);
const code = chalk.hex(COL.code);
const muted = chalk.hex(COL.muted);

export type BowlState = {
  water: { ratio: number; value: string; note?: string };
  tokens: { ratio: number; value: string; note?: string };
  code: { ratio: number; value: string; note?: string };
};

const WIDTH = 24;
const FRAME_MS = 70;

function clamp(n: number) {
  return Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));
}

function paint(color: typeof water, ratio: number, done: boolean): string {
  const r = clamp(ratio);
  const filled = Math.round(r * WIDTH);
  const head = filled > 0 && !done && filled < WIDTH ? 1 : 0;
  return (
    color("█".repeat(Math.max(0, filled - head))) +
    (head ? color.dim("▓") : "") +
    muted("░".repeat(Math.max(0, WIDTH - filled)))
  );
}

function truncate(s: string, max: number) {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1)}…`;
}

/**
 * Three pigments poured into one bowl: the bars fill at the same time and are
 * repainted in place, so a sync reads as one continuous mix rather than three
 * separate steps.
 */
export class Bowl {
  private state: BowlState = {
    water: { ratio: 0, value: "-" },
    tokens: { ratio: 0, value: "-" },
    code: { ratio: 0, value: "-" },
  };
  private painted = false;
  private lastFrame = 0;
  private readonly tty = Boolean(process.stdout.isTTY);

  update(patch: Partial<BowlState>, force = false) {
    this.state = { ...this.state, ...patch };
    const now = Date.now();
    if (!force && now - this.lastFrame < FRAME_MS) return;
    this.lastFrame = now;
    this.paint();
  }

  private lines(): string[] {
    const rows: [string, typeof water, BowlState["water"]][] = [
      ["water ", water, this.state.water],
      ["tokens", tokens, this.state.tokens],
      ["code  ", code, this.state.code],
    ];
    return rows.map(([label, color, row]) => {
      const done = clamp(row.ratio) >= 1;
      const pct = String(Math.round(clamp(row.ratio) * 100)).padStart(3, " ");
      const value = color(row.value.padEnd(26));
      const note = row.note ? muted(truncate(row.note, 34)) : "";
      return `  ${color(label)} ${paint(color, row.ratio, done)} ${muted(
        `${pct}%`
      )}  ${value} ${note}`;
    });
  }

  private paint() {
    if (!this.tty) return;
    if (this.painted) process.stdout.write(`\x1b[3A`);
    for (const line of this.lines()) {
      process.stdout.write(`\r\x1b[K${line}\n`);
    }
    this.painted = true;
  }

  /** Final repaint, always visible even when piped to a file */
  finish() {
    if (this.tty) {
      this.paint();
      return;
    }
    for (const line of this.lines()) console.log(line);
  }
}

export function renderBar(
  label: string,
  current: number,
  total: number,
  extra = "",
  tint: "water" | "tokens" | "code" = "code"
) {
  const t = Math.max(total, 1);
  const ratio = clamp(current / t);
  const filled = Math.round(ratio * WIDTH);
  const color =
    tint === "water" ? water : tint === "tokens" ? tokens : code;
  const bar =
    color("█".repeat(filled)) + muted("░".repeat(Math.max(0, WIDTH - filled)));
  const pct = String(Math.round(ratio * 100)).padStart(3, " ");
  process.stdout.write(
    `\r\x1b[K  ${label} ${bar} ${pct}%${extra ? muted(`  ${extra}`) : ""}`
  );
  if (current >= total) process.stdout.write("\n");
}

export function clearLine() {
  process.stdout.write("\r\x1b[K");
}

export function printBowlLegend() {
  console.log(
    muted("  bowl  ") +
      water("■ water") +
      muted(" · ") +
      tokens("■ tokens + $") +
      muted(" · ") +
      code("■ lines") +
      muted("   all measured locally")
  );
}
