"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Mark";
import { GitHubStarButton } from "@/components/GitHubStarButton";

const LINKS = [
  { href: "/app", label: "board", match: (p: string) => p === "/app" },
  {
    href: "/app/friends",
    label: "friends",
    match: (p: string) => p.startsWith("/app/friends"),
  },
  {
    href: "/app/account",
    label: "account",
    match: (p: string) => p.startsWith("/app/account"),
  },
];

export function Nav({
  handle,
  avatarUrl,
  signedIn,
}: {
  handle?: string | null;
  avatarUrl?: string | null;
  signedIn?: boolean;
}) {
  const pathname = usePathname() || "/";
  const [progress, setProgress] = useState(false);

  useEffect(() => {
    setProgress(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-black/90 backdrop-blur-md">
      {progress ? (
        <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-white/5">
          <div className="nav-progress h-full w-1/3 bg-[var(--mint)]" />
        </div>
      ) : null}
      <div className="mx-auto flex h-12 w-full max-w-[100vw] items-center justify-between gap-2 px-3 sm:h-14 sm:px-4 md:px-6">
        <Link
          href={signedIn ? "/app" : "/"}
          className="flex min-w-0 shrink items-center gap-1.5 sm:gap-2"
          onClick={() => setProgress(true)}
        >
          <Mark className="h-5 w-5 shrink-0" />
          <span className="truncate text-[13px] font-medium tracking-tight text-white sm:text-[14px]">
            whocodedmore
          </span>
        </Link>

        {signedIn ? (
          <div className="flex min-w-0 items-center gap-1 sm:gap-2 md:gap-3">
            <GitHubStarButton
              compact
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--line)] bg-[#0a0a0a] text-[var(--muted)] transition hover:border-[#444] hover:text-white sm:w-auto sm:gap-1.5 sm:px-2.5 sm:text-[12px]"
              labelClassName="hidden sm:inline"
            />
            <nav className="flex min-w-0 max-w-[48vw] items-center overflow-x-auto sm:max-w-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {LINKS.map((l) => {
                const active = l.match(pathname);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setProgress(true)}
                    className={`relative shrink-0 px-2 py-1.5 text-[12px] transition sm:px-3 sm:text-[13px] ${
                      active
                        ? "text-white"
                        : "text-[var(--muted)] hover:text-white"
                    }`}
                  >
                    {l.label}
                    {active ? (
                      <span className="absolute inset-x-2 -bottom-[11px] h-px bg-[var(--mint)] sm:inset-x-3 sm:-bottom-[13px]" />
                    ) : null}
                  </Link>
                );
              })}
            </nav>
            <Link
              href="/app/account"
              onClick={() => setProgress(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden border border-[var(--line)] bg-[#111]"
              title={handle ? `@${handle}` : "Account"}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  avatarUrl ||
                  (handle
                    ? `https://avatars.githubusercontent.com/${handle}`
                    : "/mark.svg")
                }
                alt=""
                className="h-full w-full object-cover"
              />
            </Link>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <GitHubStarButton
              compact
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--line)] bg-[#0a0a0a] text-[var(--muted)] transition hover:border-[#444] hover:text-white sm:w-auto sm:gap-1.5 sm:px-2.5 sm:text-[12px]"
              labelClassName="hidden sm:inline"
            />
            <Link
              href="/docs"
              className="hidden text-[13px] text-[var(--muted)] hover:text-white md:inline"
            >
              Docs
            </Link>
            <Link
              href="/login"
              className="hidden text-[13px] text-[var(--muted)] hover:text-white sm:inline"
            >
              Sign in
            </Link>
            <Link
              href="/login"
              className="btn-white !h-8 !px-2.5 !text-[12px] sm:!px-3"
            >
              Get started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
