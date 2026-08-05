import { waterQuip } from "@/lib/water-quips";

/** Profile callout under water stats. */
export function WaterRealization({
  liters,
  seed,
  compact = false,
}: {
  liters: number;
  seed: string;
  compact?: boolean;
}) {
  const quip = waterQuip(liters, seed);
  if (!quip) return null;

  if (compact) {
    return (
      <p
        className="mt-0.5 truncate text-[11px] leading-snug text-[var(--water)]/80"
        title={quip.line}
      >
        {quip.short}
      </p>
    );
  }

  return (
    <div className="mt-3 border border-[var(--water)]/25 bg-[var(--water)]/[0.06] px-3 py-2.5 sm:px-4">
      <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--water)]">
        Water check
      </p>
      <p className="mt-1 text-[13px] leading-relaxed text-[#c8d9ea]">
        {quip.line}
      </p>
    </div>
  );
}
