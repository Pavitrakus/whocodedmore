export function RouteLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] w-full flex-1 flex-col items-center justify-center gap-3 px-5">
      <div className="h-8 w-8 border border-[var(--line)] border-t-[var(--mint)] animate-spin" />
      <p className="font-mono text-[12px] text-[var(--muted)]">{label}…</p>
    </div>
  );
}
