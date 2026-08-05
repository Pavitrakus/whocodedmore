"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function GoogleRedirectNotice({ next }: { next: string }) {
  const router = useRouter();
  const [seconds, setSeconds] = useState(5);
  const githubHref = `/auth/signin?provider=github&next=${encodeURIComponent(next)}`;

  useEffect(() => {
    if (seconds <= 0) {
      router.replace(githubHref);
      return;
    }
    const t = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [seconds, router, githubHref]);

  return (
    <div className="w-full">
      <p className="text-[14px] leading-relaxed text-[var(--muted)]">
        Google login is not active at the moment.
      </p>
      <p className="mt-3 text-[14px] leading-relaxed text-white">
        Redirecting to GitHub login in{" "}
        <span className="font-mono text-[var(--mint)]">{seconds}</span>
        {seconds === 1 ? " second" : " seconds"}.
      </p>

      <div className="mt-8 flex flex-col gap-2">
        <Link href={githubHref} className="btn-white w-full text-center">
          Continue with GitHub now →
        </Link>
        <Link
          href="/login"
          className="btn-outline w-full text-center !text-[13px]"
        >
          Back to login
        </Link>
      </div>
    </div>
  );
}
