/** Brand colours for OG / share cards */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const OG = {
  bg: "#050505",
  panel: "#0a0a0a",
  line: "#1c1c1c",
  muted: "#8b8b8b",
  white: "#f5f5f5",
  mint: "#3dffb5",
  water: "#4da3ff",
  tokens: "#ff9f1c",
} as const;

export const OG_SIZE = { width: 1200, height: 630 } as const;

/** Brand logo as a data URL for ImageResponse (transparent PNG). */
export function logoDataUrl(): string {
  try {
    const buf = readFileSync(join(process.cwd(), "public", "logo-mark.png"));
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    return "";
  }
}

export function fmtCompact(n: number): string {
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

export function fmtLitersOg(liters: number): string {
  if (!liters || liters <= 0) return "-";
  if (liters < 1) return `${Math.round(liters * 1000)} ml`;
  if (liters < 1000) return `${liters.toFixed(1)} L`;
  if (liters < 1_000_000) return `${(liters / 1000).toFixed(2)} kL`;
  return `${(liters / 1_000_000).toFixed(2)} ML`;
}
