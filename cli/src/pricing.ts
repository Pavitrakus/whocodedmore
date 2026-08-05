/**
 * Published list prices (USD / 1M tokens). Prefer agent-logged cost when
 * present; fall back to fuzzy model match. Free / unknown-local models → $0.
 */
export type PriceRow = {
  input: number;
  output: number;
  cacheRead?: number;
  cacheWrite?: number;
};

/** Order matters — first fuzzy match wins */
const MODEL_PRICES: { match: RegExp; price: PriceRow }[] = [
  // Anthropic Claude
  { match: /claude[-_]?opus[-_]?4/i, price: { input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75 } },
  { match: /claude[-_]?sonnet[-_]?4/i, price: { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 } },
  { match: /claude[-_]?haiku[-_]?4|claude[-_]?haiku[-_]?3\.5/i, price: { input: 0.8, output: 4, cacheRead: 0.08, cacheWrite: 1 } },
  { match: /claude[-_]?3[-_]?5[-_]?sonnet|claude[-_]?3\.5[-_]?sonnet/i, price: { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 } },
  { match: /claude[-_]?3[-_]?opus/i, price: { input: 15, output: 75, cacheRead: 1.5, cacheWrite: 18.75 } },
  { match: /claude[-_]?3[-_]?haiku/i, price: { input: 0.25, output: 1.25, cacheRead: 0.03, cacheWrite: 0.3 } },
  // OpenAI
  { match: /gpt[-_]?5|o3[-_]?pro/i, price: { input: 15, output: 60, cacheRead: 1.5 } },
  { match: /o3(?![-_]?mini)|o1(?![-_]?mini)/i, price: { input: 10, output: 40, cacheRead: 2.5 } },
  { match: /o4[-_]?mini|o3[-_]?mini|o1[-_]?mini/i, price: { input: 1.1, output: 4.4, cacheRead: 0.275 } },
  { match: /gpt[-_]?4\.1(?![-_]?mini|[-_]?nano)/i, price: { input: 2, output: 8, cacheRead: 0.5 } },
  { match: /gpt[-_]?4\.1[-_]?mini/i, price: { input: 0.4, output: 1.6, cacheRead: 0.1 } },
  { match: /gpt[-_]?4o(?![-_]?mini)/i, price: { input: 2.5, output: 10, cacheRead: 1.25 } },
  { match: /gpt[-_]?4o[-_]?mini/i, price: { input: 0.15, output: 0.6, cacheRead: 0.075 } },
  { match: /codex[-_]?mini|gpt[-_]?5[-_]?codex/i, price: { input: 1.5, output: 6, cacheRead: 0.375 } },
  // Google
  { match: /gemini[-_]?2\.5[-_]?pro|gemini[-_]?2[-_]?5[-_]?pro/i, price: { input: 1.25, output: 10, cacheRead: 0.315 } },
  { match: /gemini[-_]?2\.5[-_]?flash|gemini[-_]?2[-_]?5[-_]?flash/i, price: { input: 0.3, output: 2.5, cacheRead: 0.075 } },
  { match: /gemini[-_]?2\.0[-_]?flash|gemini[-_]?flash/i, price: { input: 0.1, output: 0.4, cacheRead: 0.025 } },
  { match: /gemini[-_]?pro/i, price: { input: 1.25, output: 5, cacheRead: 0.315 } },
  // Others commonly seen in coding CLIs
  { match: /deepseek[-_]?r1|deepseek[-_]?reasoner/i, price: { input: 0.55, output: 2.19 } },
  { match: /deepseek[-_]?v3|deepseek[-_]?chat/i, price: { input: 0.27, output: 1.1 } },
  { match: /qwen[-_]?(2\.5|3).*72b|qwen[-_]?max/i, price: { input: 0.4, output: 1.2 } },
  { match: /qwen|kimi|moonshot|mistral|llama|glm|grok/i, price: { input: 0.5, output: 1.5 } },
  // Explicit free / zero-cost local or promo models
  { match: /free|local|ollama|big[-_]?pickle|mimo/i, price: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } },
];

/** Mid-range coding agent default when model is missing */
export const DEFAULT_PRICE: PriceRow = {
  input: 3,
  output: 15,
  cacheRead: 0.3,
  cacheWrite: 3.75,
};

export function priceForModel(model: string | null | undefined): PriceRow {
  if (!model) return DEFAULT_PRICE;
  for (const row of MODEL_PRICES) {
    if (row.match.test(model)) return row.price;
  }
  return DEFAULT_PRICE;
}

export function estimateCostUsd(
  model: string | null | undefined,
  usage: {
    input?: number;
    output?: number;
    cacheRead?: number;
    cacheWrite?: number;
  }
): number {
  const p = priceForModel(model);
  const m = 1_000_000;
  return (
    ((usage.input || 0) / m) * p.input +
    ((usage.output || 0) / m) * p.output +
    ((usage.cacheRead || 0) / m) * (p.cacheRead ?? p.input * 0.1) +
    ((usage.cacheWrite || 0) / m) * (p.cacheWrite ?? p.input * 1.25)
  );
}
