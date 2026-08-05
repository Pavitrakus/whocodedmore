"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

/** Link that shows instant feedback while the next route loads */
export function InstantLink({
  href,
  className,
  children,
  title,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
  title?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();

  return (
    <Link
      href={href}
      title={title}
      onClick={(e) => {
        if (
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          e.button !== 0
        ) {
          return;
        }
        if (href === pathname) return;
        e.preventDefault();
        start(() => {
          router.push(href);
        });
      }}
      className={`${className || ""} ${pending ? "opacity-60" : ""}`}
      aria-busy={pending}
    >
      {children}
    </Link>
  );
}
