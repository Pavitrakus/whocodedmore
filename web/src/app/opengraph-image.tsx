import { ImageResponse } from "next/og";
import { getBoardImpact, getLeaderboard } from "@/lib/leaderboard";
import {
  fmtCompact,
  fmtLitersOg,
  logoDataUrl,
  OG,
  OG_SIZE,
} from "@/lib/og-theme";

export const runtime = "nodejs";
export const alt =
  "Who coded more? Lines of code and water used on whocodedmore.com";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 300;

async function loadFont() {
  try {
    const res = await fetch(
      "https://cdn.jsdelivr.net/fontsource/fonts/ibm-plex-sans@latest/latin-500-normal.ttf",
      { next: { revalidate: 86400 } }
    );
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  let lines = 0;
  let water = 0;
  try {
    const [board, impact] = await Promise.all([
      getLeaderboard(),
      getBoardImpact(),
    ]);
    lines = board.totalLines || 0;
    water = impact.totalWater || 0;
  } catch {
    /* soft fail — still render the card */
  }

  const fontData = await loadFont();
  const logo = logoDataUrl();
  const linesText =
    lines > 0
      ? `${fmtCompact(lines)} lines of code written so far`
      : "Lines of code written so far";
  const waterText =
    water > 0
      ? `${fmtLitersOg(water)} of water used`
      : "Water used tracked from tokens";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#050505",
          color: "#f5f5f5",
          fontFamily: fontData ? "IBM Plex Sans" : "sans-serif",
          padding: "64px 72px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 22,
            color: "#8b8b8b",
            letterSpacing: 0.5,
          }}
        >
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logo}
              width={56}
              height={56}
              alt=""
              style={{ objectFit: "contain" }}
            />
          ) : (
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: OG.mint,
                display: "flex",
              }}
            />
          )}
          whocodedmore
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              fontSize: 72,
              fontWeight: 500,
              letterSpacing: -2,
              lineHeight: 1.05,
            }}
          >
            Who coded more?
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              fontSize: 30,
              color: "#a3a3a3",
              lineHeight: 1.35,
            }}
          >
            <div style={{ display: "flex", color: OG.mint }}>{linesText}</div>
            <div style={{ display: "flex", color: OG.water }}>{waterText}</div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: 22,
            color: "#6b6b6b",
            letterSpacing: 0.3,
          }}
        >
          whocodedmore.com
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: fontData
        ? [
            {
              name: "IBM Plex Sans",
              data: fontData,
              style: "normal" as const,
              weight: 500 as const,
            },
          ]
        : undefined,
    }
  );
}
