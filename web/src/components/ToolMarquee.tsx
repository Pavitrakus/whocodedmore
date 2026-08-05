import { TOOLS } from "@/components/ToolLogos";

/** Infinite horizontal marquee of monochrome CLI / agent marks */
export function ToolMarquee() {
  const row = [...TOOLS, ...TOOLS];

  return (
    <div className="w-full max-w-full min-w-0 overflow-hidden border border-[var(--line)] bg-[#050505]">
      <p className="border-b border-[var(--line)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted)]">
        counts lines · tracks tokens too
      </p>
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#050505] via-[#050505]/70 to-transparent sm:w-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#050505] via-[#050505]/70 to-transparent sm:w-10" />
        <div className="marquee-track flex w-max gap-2 py-2.5 pl-2">
          {row.map((t, i) => (
            <div
              key={`${t.id}-${i}`}
              className="flex shrink-0 items-center gap-1.5 border border-[var(--line)] bg-black px-2.5 py-1.5 text-[var(--muted)]"
              title={t.name}
            >
              <span className="text-white/75">
                <t.Icon className="h-3.5 w-3.5" />
              </span>
              <span className="whitespace-nowrap font-mono text-[10px]">
                {t.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
