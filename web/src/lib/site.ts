/** Site-wide constants */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://whocodedmore.com"
).trim() || "https://whocodedmore.com";

export const GITHUB_URL =
  process.env.NEXT_PUBLIC_GITHUB_URL ||
  "https://github.com/Pavitrakus/whocodedmore";

/**
 * Water estimate matching CLI / llm-water-tracker published rate:
 * 0.01 ml per token (cache reads treated ~0.1× upstream in the CLI).
 */
export const WATER_ML_PER_TOKEN = 0.01;

export function litersFromTokens(tokens: number): number {
  return ((Number(tokens) || 0) * WATER_ML_PER_TOKEN) / 1000;
}

export function formatLiters(liters: number): string {
  if (liters <= 0) return "-";
  if (liters < 1) return `${Math.round(liters * 1000)} ml`;
  if (liters < 1000) return `${liters.toFixed(1)} L`;
  if (liters < 1_000_000) return `${(liters / 1000).toFixed(2)} kL`;
  return `${(liters / 1_000_000).toFixed(2)} ML`;
}
