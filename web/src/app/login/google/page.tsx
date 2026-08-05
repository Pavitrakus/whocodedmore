import Link from "next/link";
import { redirect } from "next/navigation";
import { Mark } from "@/components/Mark";
import { GoogleRedirectNotice } from "@/components/GoogleRedirectNotice";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/auth-url";

export const metadata = { title: "Google login" };

export default async function GoogleLoginNoticePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/app");

  const { next: nextRaw } = await searchParams;
  const next = safeNextPath(nextRaw || "/app");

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
          <span className="text-[14px] font-medium text-white">
            whocodedmore
          </span>
        </Link>
        <div className="panel p-5 sm:p-7 md:p-8">
          <h1 className="text-2xl font-medium tracking-tight text-white">
            Google login
          </h1>
          <div className="mt-6">
            <GoogleRedirectNotice next={next} />
          </div>
        </div>
        <p className="mt-6 text-center text-[12px] text-[var(--muted)]">
          GitHub works now. Google is coming later.
        </p>
      </div>
    </main>
  );
}
