/** Brand mark — burning glass of water + money (transparent PNG). */
export function Mark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-mark.png"
      alt=""
      width={64}
      height={64}
      className={`${className} object-contain`}
      aria-hidden
      draggable={false}
    />
  );
}
