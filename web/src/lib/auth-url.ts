import { SITE_URL } from "@/lib/site";

/** Canonical public origin. Never trust empty env or ephemeral *.vercel.app. */
export function getSiteUrl(request?: Request): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim();
  if (
    configured &&
    !configured.includes("localhost") &&
    !configured.includes("127.0.0.1") &&
    !configured.endsWith(".vercel.app")
  ) {
    return configured.replace(/\/$/, "");
  }

  if (request) {
    const proto = request.headers.get("x-forwarded-proto") || "https";
    const host =
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      "";
    if (
      host &&
      !host.includes("localhost") &&
      !host.includes("127.0.0.1") &&
      !host.endsWith(".vercel.app")
    ) {
      return `${proto}://${host}`.replace(/\/$/, "");
    }
  }

  return SITE_URL.replace(/\/$/, "") || "https://whocodedmore.com";
}

export function safeNextPath(raw: string | null | undefined, fallback = "/app") {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}
