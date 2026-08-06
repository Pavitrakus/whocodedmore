import Link from "next/link";
import { redirect } from "next/navigation";
import { Mark } from "@/components/Mark";
import { SignInPanel } from "@/components/SignInPanel";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";
import { getActiveBan } from "@/lib/require-ban";

export const metadata = { title: "Get started" };

export default async function LoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    try {
      const profile = await ensureProfile(user);
      if (getActiveBan(profile)) redirect("/banned");
    } catch {
      /* continue to /app */
    }
    redirect("/app");
  }

  return (
    <main className="relative flex min-h-[calc(100dvh-3rem)] w-full min-w-0 flex-1 items-center justify-center overflow-x-hidden px-4 py-12 sm:min-h-[calc(100dvh-3.5rem)] sm:px-5 sm:py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(#141414 1px, transparent 1px), linear-gradient(90deg, #141414 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="relative z-10 w-full max-w-md min-w-0">
        <Link href="/" className="mb-8 inline-flex items-center gap-2">
          <Mark className="h-6 w-6 shrink-0" />
          <span className="text-[14px] font-medium text-white">whocodedmore</span>
        </Link>
        <div className="panel p-5 sm:p-7 md:p-8">
          <h1 className="text-2xl font-medium tracking-tight text-white">
            Get started
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--muted)]">
            Sync your lines, follow friends, climb the board.
          </p>
          <div className="mt-8">
            <SignInPanel />
          </div>
        </div>
        <p className="mt-6 text-center text-[12px] text-[var(--muted)]">
          <Link href="/" className="hover:text-white">
            ← Back
          </Link>
        </p>
      </div>
    </main>
  );
}
