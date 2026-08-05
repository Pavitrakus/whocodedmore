import { formatCompact } from "@/lib/types";

type Day = { date: string; tokens: number; costUsd: number; waterLiters: number };

/** GitHub-style activity heatmap from daily token rows (last ~16 weeks). */
export function ActivityHeatmap({
  daily,
  weeks = 16,
}: {
  daily: Day[];
  weeks?: number;
}) {
  const byDay = new Map(daily.map((d) => [d.date, d]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const cells: {
    date: string;
    tokens: number;
    level: number;
    week: number;
    dow: number;
  }[] = [];

  const totalDays = weeks * 7;
  const start = new Date(today);
  start.setDate(start.getDate() - (totalDays - 1));
  // Align to Sunday
  start.setDate(start.getDate() - start.getDay());

  const end = new Date(start);
  end.setDate(end.getDate() + weeks * 7 - 1);

  for (let d = new Date(start); d <= today && d <= end; d.setDate(d.getDate() + 1)) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const key = `${y}-${m}-${day}`;
    const tokens = byDay.get(key)?.tokens || 0;
    const week = Math.floor(
      (d.getTime() - start.getTime()) / (7 * 86_400_000)
    );
    cells.push({
      date: key,
      tokens,
      level: intensity(tokens),
      week,
      dow: d.getDay(),
    });
  }

  const total = daily.reduce((a, d) => a + d.tokens, 0);

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[13px] text-white">Activity</h2>
        <p className="font-mono text-[11px] text-[var(--muted)]">
          {formatCompact(total)} tok · {weeks}w
        </p>
      </div>
      <div className="overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div
          className="grid w-max gap-[3px]"
          style={{
            gridTemplateColumns: `repeat(${weeks}, 11px)`,
            gridTemplateRows: "repeat(7, 11px)",
            gridAutoFlow: "column",
          }}
        >
          {cells.map((c) => (
            <div
              key={c.date}
              title={
                c.tokens > 0
                  ? `${c.date}: ${formatCompact(c.tokens)} tokens`
                  : `${c.date}: no activity`
              }
              className={`h-[11px] w-[11px] ${levelClass(c.level)}`}
            />
          ))}
        </div>
      </div>
      <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className={`h-[11px] w-[11px] ${levelClass(l)}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}

function intensity(tokens: number) {
  if (tokens <= 0) return 0;
  if (tokens < 40_000) return 1;
  if (tokens < 120_000) return 2;
  if (tokens < 280_000) return 3;
  return 4;
}

function levelClass(level: number) {
  switch (level) {
    case 1:
      return "bg-[var(--mint)]/20";
    case 2:
      return "bg-[var(--mint)]/40";
    case 3:
      return "bg-[var(--mint)]/65";
    case 4:
      return "bg-[var(--mint)]";
    default:
      return "bg-[#141414]";
  }
}
