import { Mark } from "@/components/Mark";
import { banDaysLeft, type BanInfo } from "@/lib/bans";

export function BanScreen({ ban }: { ban: BanInfo }) {
  const days = banDaysLeft(ban.until);
  const untilLocal = ban.until.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <main className="relative flex min-h-[calc(100dvh-3.5rem)] flex-1 flex-col items-center justify-center overflow-hidden px-5 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 30%, rgba(255,80,80,0.12), transparent 65%)",
        }}
      />
      <div className="relative z-10 mx-auto w-full max-w-lg text-center">
        <Mark className="mx-auto h-14 w-14 opacity-80" />
        <p className="mt-6 text-[11px] uppercase tracking-[0.2em] text-red-400/80">
          account suspended
        </p>
        <h1 className="mt-3 text-[clamp(1.6rem,5vw,2.2rem)] font-semibold tracking-tight text-white">
          Banned for {days} day{days === 1 ? "" : "s"}
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted)]">
          {ban.reason}
        </p>
        <p className="mt-6 font-mono text-[13px] text-white/70">
          @{ban.handle}
        </p>
        <p className="mt-2 text-[12px] text-[var(--muted)]">
          Suspension ends {untilLocal}. Until then you can&apos;t sync, climb
          the board, or use the product.
        </p>
        <form action="/auth/signout" method="post" className="mt-10">
          <button type="submit" className="btn-outline !h-10 px-5 text-[13px]">
            Sign out
          </button>
        </form>
      </div>
    </main>
  );
}
