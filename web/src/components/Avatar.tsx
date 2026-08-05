"use client";

import { useState } from "react";

/** Profile image with graceful fallback (fixes broken GH handle lookups). */
export function Avatar({
  src,
  handle,
  size = 40,
  className = "",
}: {
  src?: string | null;
  handle: string;
  size?: number;
  className?: string;
}) {
  const primary =
    src ||
    `https://github.com/${handle}.png?size=${size * 2}`;
  const fallback = `https://api.dicebear.com/9.x/glass/svg?seed=${encodeURIComponent(handle)}&size=${size * 2}`;
  const [url, setUrl] = useState(primary);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      onError={() => {
        if (url !== fallback) setUrl(fallback);
      }}
      className={`shrink-0 border border-[var(--line)] object-cover bg-[#111] ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
