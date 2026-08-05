/** Brand colours for OG / share cards */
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

export function fmtCompact(n: number): string {
  const v = Number(n) || 0;
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return new Intl.NumberFormat("en-US").format(v);
}

export function fmtLitersOg(liters: number): string {
  if (!liters || liters <= 0) return "-";
  if (liters < 1) return `${Math.round(liters * 1000)} ml`;
  if (liters < 1000) return `${liters.toFixed(1)} L`;
  return `${(liters / 1000).toFixed(2)} kL`;
}
