import { formatLiters } from "@/lib/site";

/** Everyday comparisons for AI-estimated cooling water (fun, not science class). */
export const GLASS_L = 0.25; // ~250 ml
export const HUMAN_DAY_L = 2; // ~2 L drinking water / day
const BOTTLE_L = 0.5;
const FLUSH_L = 6;
const SHOWER_L = 65;
const BATH_L = 80;
const KETTLE_L = 1.5;
const COFFEE_CUP_L = 0.15; // what's in the mug, not farm footprint

export function glassesFromLiters(liters: number): number {
  return (Number(liters) || 0) / GLASS_L;
}

export function humanDaysFromLiters(liters: number): number {
  return (Number(liters) || 0) / HUMAN_DAY_L;
}

function hash01(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10_000) / 10_000;
}

export function niceNum(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1_000_000_000) {
    const x = n / 1_000_000_000;
    return `${x >= 10 ? x.toFixed(1) : x.toFixed(2)}`.replace(/\.?0+$/, "") + "B";
  }
  if (n >= 1_000_000) {
    const x = n / 1_000_000;
    return `${x >= 10 ? x.toFixed(1) : x.toFixed(1)}`.replace(/\.0$/, "") + "M";
  }
  if (n >= 10_000) return `${Math.round(n / 1000)}K`;
  if (n >= 100) return Math.round(n).toLocaleString("en-US");
  if (n >= 10) return n.toFixed(0);
  if (n >= 1) return n.toFixed(1);
  return n.toFixed(2);
}

export type WaterQuip = {
  /** One-liner for profile / board hover */
  line: string;
  /** Even shorter for tight UI */
  short: string;
};

/**
 * Pick a funny but readable realization from liters.
 * Seed (handle) keeps the same quip stable per person.
 */
export function waterQuip(
  liters: number,
  seed = "water"
): WaterQuip | null {
  const L = Number(liters) || 0;
  if (L <= 0) return null;

  const glasses = L / GLASS_L;
  const days = L / HUMAN_DAY_L;
  const bottles = L / BOTTLE_L;
  const flushes = L / FLUSH_L;
  const showers = L / SHOWER_L;
  const baths = L / BATH_L;
  const kettles = L / KETTLE_L;
  const coffees = L / COFFEE_CUP_L;
  const amount = formatLiters(L);

  const options: WaterQuip[] = [
    {
      short: `${niceNum(glasses)} glasses`,
      line: `${amount} of cooling water · about ${niceNum(glasses)} drinking glasses`,
    },
    {
      short: `${niceNum(days)} human days`,
      line: `With ${amount}, a normal person would drink that much in about ${niceNum(days)} days`,
    },
    {
      short: `${niceNum(bottles)} bottles`,
      line: `${amount} · that's roughly ${niceNum(bottles)} half-liter bottles lined up`,
    },
    {
      short: `${niceNum(flushes)} flushes`,
      line: `${amount} of AI water · around ${niceNum(flushes)} toilet flushes (yes, really)`,
    },
    {
      short: `${niceNum(kettles)} kettles`,
      line: `${amount} · enough to fill about ${niceNum(kettles)} kettles for tea`,
    },
    {
      short: `${niceNum(coffees)} coffee cups`,
      line: `${amount} burned for tokens · that's ~${niceNum(coffees)} coffee cups of plain water`,
    },
  ];

  if (showers >= 0.15) {
    options.push({
      short: `${niceNum(showers)} showers`,
      line: `${amount} · about ${niceNum(showers)} quick showers' worth of water`,
    });
  }
  if (baths >= 0.1) {
    options.push({
      short: `${niceNum(baths)} baths`,
      line: `${amount} · roughly ${niceNum(baths)} full bathtubs (please don't)`,
    });
  }
  if (days >= 30) {
    options.push({
      short: `${niceNum(days / 30)} months drinking`,
      line: `${amount} · an average human would sip that over ~${niceNum(days / 30)} months`,
    });
  }
  if (days >= 365) {
    options.push({
      short: `${niceNum(days / 365)} years drinking`,
      line: `${amount} · that's ~${niceNum(days / 365)} years of drinking water for one human`,
    });
  }
  if (L < 0.05) {
    options.push({
      short: "a few sips",
      line: `${amount} · still tiny. A few sips. The model was thirsty-ish.`,
    });
  }

  const i = Math.floor(hash01(`${seed}:${Math.round(L * 100)}`) * options.length);
  return options[Math.min(i, options.length - 1)]!;
}
