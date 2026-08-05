import Link from "next/link";
import { redirect } from "next/navigation";
import { Mark } from "@/components/Mark";
import { SignInPanel } from "@/components/SignInPanel";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/app");

  return (
    <main className="relative flex min-h-[calc(100vh-3.5rem)] flex-1 items-center justify-center px-5 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "linear-gradient(#141414 1px, transparent 1px), linear-gradient(90deg, #141414 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="relative z-10 w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2">
          <Mark className="h-6 w-6" />
          <span className="text-[14px] font-medium text-white">whocodedmore</span>
        </Link>
        <div className="panel p-7 md:p-8">
          <h1 className="text-2xl font-medium tracking-tight text-white">
            Jump in
          </h1>
          <p className="mt-2 text-[14px] text-[var(--muted)]">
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
