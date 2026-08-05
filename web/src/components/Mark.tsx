/** Chill fun mark — soft brackets + mint wink, not a trading glyph */
export function Mark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M11 8L6 16L11 24"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 8L26 16L21 24"
        stroke="white"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* wink / spark */}
      <circle cx="16" cy="16" r="2.2" fill="#3DFFB5" />
      <path
        d="M16 11.5V10"
        stroke="#3DFFB5"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
