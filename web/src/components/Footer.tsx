import Link from "next/link";
import { Mark } from "@/components/Mark";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--line)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-5 py-8 text-[12px] text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Mark className="h-3.5 w-3.5 opacity-70" />
          <span>whocodedmore</span>
        </div>
        <nav className="flex flex-wrap gap-5">
          <Link href="/docs" className="hover:text-white">
            Docs
          </Link>
          <Link href="/privacy" className="hover:text-white">
            Privacy
          </Link>
          <Link href="/app" className="hover:text-white">
            Leaderboard
          </Link>
          <a href="mailto:hello@whocodedmore.com" className="hover:text-white">
            Contact
          </a>
        </nav>
        <span className="font-mono">numbers only</span>
      </div>
    </footer>
  );
}
