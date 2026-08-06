import { Syne } from "next/font/google";
import type { Metadata } from "next";

const syne = Syne({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-cli-display",
});

export const metadata: Metadata = {
  title: "CLI login",
  description: "Paste your one-time code into the terminal to sync whocodedmore.",
  robots: { index: false, follow: false },
};

export default function CliAuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className={`${syne.variable} min-h-0 flex-1`}>{children}</div>;
}
