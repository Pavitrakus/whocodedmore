import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SiteChrome } from "@/components/SiteChrome";
import { SITE_URL } from "@/lib/site";
import { isHandleManuallyBanned } from "@/lib/bans";
import "./globals.css";

const sans = IBM_Plex_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const site =
  (SITE_URL && !SITE_URL.includes("localhost")
    ? SITE_URL
    : "https://whocodedmore.com"
  ).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "whocodedmore",
    template: "%s · whocodedmore",
  },
  description:
    "Track tokens burned, water used, and lines of code. Climb the leaderboard. Only numbers leave your machine.",
  applicationName: "whocodedmore",
  openGraph: {
    type: "website",
    siteName: "whocodedmore",
    title: "whocodedmore",
    description:
      "Track tokens burned, water used, and lines of code. Climb the leaderboard.",
    url: site,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "whocodedmore",
    description:
      "Track tokens burned, water used, and lines of code. Climb the leaderboard.",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const meta = user?.user_metadata || {};
  const handle = user
    ? String(
        meta.user_name ||
          meta.preferred_username ||
          user.email?.split("@")[0] ||
          ""
      ).toLowerCase() || null
    : null;
  let avatarUrl = (meta.avatar_url as string) || null;
  if (user) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("profiles")
        .select("avatar_url, handle")
        .eq("id", user.id)
        .maybeSingle();
      if (data?.avatar_url) avatarUrl = data.avatar_url;
    } catch {
      /* keep oauth avatar */
    }
  }

  const banLock = Boolean(handle && isHandleManuallyBanned(handle));

  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col overflow-x-hidden">
        <SiteChrome
          handle={banLock ? null : handle}
          avatarUrl={banLock ? null : avatarUrl}
          signedIn={Boolean(user) && !banLock}
          hideFooter={Boolean(user) || banLock}
          hideNav={banLock}
        >
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
