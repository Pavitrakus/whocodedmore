import Link from "next/link";
import { CopyCommand } from "@/components/CopyCommand";
import { GitHubStarButton } from "@/components/GitHubStarButton";

export const metadata = {
  title: "Docs",
  description: "How whocodedmore counts lines, tokens, money and water.",
};

export default function DocsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-14 md:px-8 md:py-20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
          Docs
        </p>
        <GitHubStarButton compact />
      </div>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white">
        Documentation
      </h1>
      <p className="mt-4 text-[var(--muted)]">
        One command measures three things. None of your code leaves the
        machine.
      </p>

      <section id="cli" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-xl font-semibold text-white">Install</h2>
        <div className="mt-4">
          <CopyCommand />
        </div>
        <p className="mt-3 text-sm text-[var(--muted)]">
          Or <code className="font-mono text-white/80">npm i -g whocodedmore</code>
        </p>
      </section>

      <section id="bowl" className="mt-10 scroll-mt-24">
        <h2 className="font-display text-xl font-semibold text-white">
          The three bars
        </h2>
        <ul className="mt-4 space-y-4 text-sm leading-relaxed">
          <li className="border-l-2 border-[var(--water)] pl-4">
            <span className="text-[var(--water)]">water</span>
            <p className="mt-1 text-[var(--muted)]">
              Derived from tokens at 0.01&nbsp;ml per token, with cache reads
              counted at 0.1×. It is an estimate of datacentre cooling water, not
              a meter reading. The rate is stated so you can check the maths.
            </p>
          </li>
          <li className="border-l-2 border-[var(--tokens)] pl-4">
            <span className="text-[var(--tokens)]">tokens + money</span>
            <p className="mt-1 text-[var(--muted)]">
              Read from local agent logs and, for Cursor, the same dashboard usage
              API the Cursor app uses (via your on-device session token, never
              uploaded). Claude Code, Codex, Gemini, Copilot, OpenCode, OpenClaw,
              Cline, Roo, and more. When an agent records its own cost we use that;
              otherwise we price at published list rates (
              <span className="font-mono text-white/70">list-price</span>).
            </p>
          </li>
          <li className="border-l-2 border-[var(--mint)] pl-4">
            <span className="text-[var(--mint)]">lines</span>
            <p className="mt-1 text-[var(--muted)]">
              Code lines only. Comments and blank lines are dropped.
            </p>
          </li>
        </ul>
      </section>

      <section id="authenticity" className="mt-10 scroll-mt-24">
        <h2 className="font-display text-xl font-semibold text-white">
          Why the numbers are hard to fake
        </h2>
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[var(--muted)]">
          <li>
            · A folder is only counted when it contains a <code className="text-white/70">.git</code>{" "}
            directory, so pointing the CLI at your whole disk does nothing.
          </li>
          <li>
            · Dependencies, build output, lockfiles, minified and generated files
            are skipped, and any single file above 400&nbsp;KB is ignored.
          </li>
          <li>
            · Codex writes running totals per session, so we take the maximum per
            session instead of adding every event. Claude entries are deduped by
            message and request id.
          </li>
          <li>
            · The server rejects a sync when language totals disagree with the
            headline number, when the per-agent split does not add up to the
            token total, or when your line count suddenly explodes.
          </li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-white">
          Commands
        </h2>
        <ul className="mt-4 space-y-3 font-mono text-sm text-[var(--muted)]">
          <li>
            <span className="text-white">npx whocodedmore@latest</span>
            <span className="block text-[var(--muted)] sm:ml-2 sm:inline">
              scan and sync
            </span>
          </li>
          <li>
            <span className="text-white">whocodedmore --dry-run</span>
            <span className="block text-[var(--muted)] sm:ml-2 sm:inline">
              scan, upload nothing
            </span>
          </li>
          <li>
            <span className="text-white">whocodedmore --dir ~/code</span>
            <span className="block text-[var(--muted)] sm:ml-2 sm:inline">
              choose paths
            </span>
          </li>
          <li>
            <span className="text-white">whocodedmore --skip-ai</span>
            <span className="block text-[var(--muted)] sm:ml-2 sm:inline">
              lines only
            </span>
          </li>
          <li>
            <span className="text-white">whocodedmore login / logout / whoami</span>
          </li>
        </ul>
      </section>

      <section id="what-leaves" className="mt-10 scroll-mt-24">
        <h2 className="font-display text-xl font-semibold text-white">
          What leaves your machine
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          Totals per language, token counts, an estimated cost, litres of water,
          and how many files were counted or skipped. Never code, prompts, paths
          or file names. See the{" "}
          <Link href="/privacy" className="text-[var(--mint)] hover:underline">
            privacy policy
          </Link>
          .
        </p>
      </section>

      <Link
        href="/app"
        className="mt-12 inline-block text-sm text-[var(--mint)] hover:underline"
      >
        Open the board →
      </Link>
    </main>
  );
}
