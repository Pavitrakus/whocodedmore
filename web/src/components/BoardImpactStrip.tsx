import { formatCompact } from "@/lib/types";
import { formatLiters } from "@/lib/site";

export function BoardImpactStrip({
  totalDevs,
  totalLines,
  totalTokens,
  totalSpend,
  totalWater,
}: {
  totalDevs: number;
  totalLines: number;
  totalTokens: number;
  totalSpend: number;
  totalWater?: number;
}) {
  const water =
    typeof totalWater === "number"
      ? totalWater
      : 0;

  const tiles = [
    {
      label: "Lines",
      value: formatCompact(totalLines),
      hint: "authentic code",
      tone: "code" as const,
    },
    {
      label: "Developers",
      value: formatCompact(totalDevs),
      hint: "public",
      tone: "code" as const,
    },
    {
      label: "Tokens",
      value: totalTokens > 0 ? formatCompact(totalTokens) : "-",
      hint: "from agent logs",
      tone: "tokens" as const,
    },
    {
      label: "Spend",
      value: totalSpend > 0 ? `$${formatCompact(totalSpend)}` : "-",
      hint: "est. list / billed",
      tone: "tokens" as const,
    },
    {
      label: "Water",
      value: formatLiters(water),
      hint: "0.01 ml / tok",
      tone: "water" as const,
    },
  ];

  const accent = {
    code: "text-[var(--mint)]",
    tokens: "text-[var(--tokens)]",
    water: "text-[var(--water)]",
  };
  const bar = {
    code: "bg-[var(--mint)]",
    tokens: "bg-[var(--tokens)]",
    water: "bg-[var(--water)]",
  };

  return (
    <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-5 sm:grid-cols-3 xl:grid-cols-5">
      {tiles.map((t) => (
        <div
          key={t.label}
          className="min-w-0 overflow-hidden border border-[var(--line)] bg-[#050505] px-2.5 py-2 sm:px-3 sm:py-2.5"
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className={`h-1.5 w-1.5 shrink-0 ${bar[t.tone]}`} />
            <div className="truncate text-[9px] uppercase tracking-[0.12em] text-[var(--muted)]">
              {t.label}
            </div>
          </div>
          <div
            className={`mt-1 truncate font-mono text-base sm:text-lg ${accent[t.tone]}`}
          >
            {t.value}
          </div>
          <div className="mt-0.5 truncate text-[10px] text-[var(--muted)]">
            {t.hint}
          </div>
        </div>
      ))}
    </div>
  );
}
