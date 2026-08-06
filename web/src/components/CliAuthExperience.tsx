"use client";

import { useEffect, useState } from "react";

/** Ambient plane — water + token fire + mint code glow. No cards. */
export function CliAuthAtmosphere() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="cli-auth-haze absolute -left-1/4 top-[-20%] h-[70%] w-[80%] rounded-full opacity-70 blur-[100px]"
        style={{
          background:
            "radial-gradient(circle at 40% 40%, rgba(77,163,255,0.28), transparent 62%)",
        }}
      />
      <div
        className="cli-auth-haze-delay absolute -right-1/4 bottom-[-10%] h-[65%] w-[75%] rounded-full opacity-80 blur-[110px]"
        style={{
          background:
            "radial-gradient(circle at 60% 50%, rgba(255,159,28,0.22), transparent 65%)",
        }}
      />
      <div
        className="absolute left-1/2 top-[38%] h-[42%] w-[55%] -translate-x-1/2 rounded-full opacity-50 blur-[90px]"
        style={{
          background:
            "radial-gradient(circle, rgba(61,255,181,0.16), transparent 70%)",
        }}
      />
      {/* soft grid — denser near edges, dies toward the code */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(ellipse 70% 55% at 50% 45%, transparent 25%, black 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 70% 55% at 50% 45%, transparent 25%, black 75%)",
        }}
      />
      {/* large brand watermark */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt=""
        className="cli-auth-mark absolute left-1/2 top-[42%] h-[min(58vw,420px)] w-[min(58vw,420px)] -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.09]"
        draggable={false}
      />
    </div>
  );
}

export function CliLoginCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 40);
    return () => window.clearTimeout(t);
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* ignore */
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const [left, right] = code.includes("-")
    ? (code.split("-") as [string, string])
    : [code, ""];

  return (
    <button
      type="button"
      onClick={copy}
      className="cli-code-hit group relative mx-auto w-full max-w-full outline-none"
      aria-label={`Login code ${code}. Click to copy.`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-6 rounded-[40%] opacity-0 blur-2xl transition duration-500 group-hover:opacity-100 group-focus-visible:opacity-100"
        style={{
          background:
            "radial-gradient(circle, rgba(61,255,181,0.2), rgba(255,159,28,0.08) 45%, transparent 70%)",
        }}
      />
      <span className="relative flex flex-col items-center gap-4 py-2 sm:gap-5">
        <span
          className="inline-flex max-w-full flex-nowrap items-baseline justify-center whitespace-nowrap font-mono text-[clamp(1.55rem,6.5vw,3.75rem)] font-medium leading-none tracking-[0.14em] tabular-nums sm:tracking-[0.2em]"
          aria-hidden={!ready}
        >
          {left.split("").map((ch, i) => (
            <span
              key={`L${i}`}
              className="cli-code-char inline-block text-[var(--mint)]"
              style={{ animationDelay: `${100 + i * 45}ms` }}
            >
              {ch}
            </span>
          ))}
          {right ? (
            <>
              <span
                className="cli-code-char mx-[0.12em] inline-block text-white/30"
                style={{ animationDelay: `${100 + left.length * 45}ms` }}
              >
                -
              </span>
              {right.split("").map((ch, i) => (
                <span
                  key={`R${i}`}
                  className="cli-code-char inline-block text-[var(--mint)]"
                  style={{
                    animationDelay: `${100 + (left.length + 1 + i) * 45}ms`,
                  }}
                >
                  {ch}
                </span>
              ))}
            </>
          ) : null}
        </span>
        {/* Accessible plain code for screen readers / selection fallback */}
        <span className="sr-only">{code}</span>
        <span className="flex items-center gap-2 text-[12px] tracking-[0.14em] text-[var(--muted)] uppercase">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              copied ? "bg-[var(--mint)]" : "bg-[var(--tokens)] live-tick"
            }`}
          />
          {copied ? "Copied — paste in terminal" : "Tap to copy"}
        </span>
      </span>
    </button>
  );
}

export function CliAuthTicker() {
  return (
    <div
      aria-hidden
      className="flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.2em] text-[var(--muted)]"
    >
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--water)]" />
        water
      </span>
      <span className="text-white/15">·</span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--tokens)]" />
        tokens
      </span>
      <span className="text-white/15">·</span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--mint)]" />
        code
      </span>
    </div>
  );
}
