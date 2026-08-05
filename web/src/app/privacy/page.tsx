import Link from "next/link";

export const metadata = {
  title: "Privacy",
  description: "What whocodedmore collects - and what it never takes.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-14 md:px-8 md:py-20">
      <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
        Legal
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white">
        Privacy policy
      </h1>
      <p className="mt-4 text-sm text-[var(--muted)]">
        Last updated {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
      </p>

      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-[var(--muted)]">
        <section>
          <h2 className="font-display text-lg font-semibold text-white">
            What we collect
          </h2>
          <p className="mt-2">
            When you sync, we store aggregate counts only: total lines of code
            per programming language, optional GitHub commit count, your GitHub
            handle/avatar if you sign in, and a last-synced timestamp.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-semibold text-white">
            What we never collect
          </h2>
          <p className="mt-2">
            We do not receive your source code, file names, directory paths,
            repository contents, prompts, or any file contents. The CLI counts
            locally and uploads numbers.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-semibold text-white">
            Auth
          </h2>
          <p className="mt-2">
            Sign-in uses GitHub OAuth via Supabase. We use that identity to
            attach counts to your public profile handle.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-semibold text-white">
            Public profiles
          </h2>
          <p className="mt-2">
            Profiles are public by default after you sync with an account. You
            can contact us to request removal of your data.
          </p>
        </section>
        <section>
          <h2 className="font-display text-lg font-semibold text-white">
            Contact
          </h2>
          <p className="mt-2">
            Questions:{" "}
            <a
              href="mailto:hello@whocodedmore.com"
              className="text-[var(--mint)] hover:underline"
            >
              hello@whocodedmore.com
            </a>
          </p>
        </section>
      </div>

      <Link
        href="/"
        className="mt-12 inline-block text-sm text-[var(--mint)] hover:underline"
      >
        ← Back home
      </Link>
    </main>
  );
}
