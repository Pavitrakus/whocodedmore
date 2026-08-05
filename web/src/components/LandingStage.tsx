/** Subtle hard-2D atmosphere - grid only, no scattered chips */
export function LandingStage() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(#141414 1px, transparent 1px), linear-gradient(90deg, #141414 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="absolute left-1/2 top-[16%] h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[var(--mint)]/[0.045] blur-3xl" />
    </div>
  );
}
