import { ImageResponse } from "next/og";
import { OG, OG_SIZE } from "@/lib/og-theme";

export const runtime = "nodejs";
export const alt =
  "whocodedmore · track tokens, water, and lines of code. Climb the leaderboard.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: OG.bg,
          color: OG.white,
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Atmosphere */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "linear-gradient(rgba(28,28,28,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(28,28,28,0.9) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            opacity: 0.45,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: -120,
            left: -80,
            width: 420,
            height: 420,
            borderRadius: 999,
            background: "rgba(61,255,181,0.14)",
            filter: "blur(8px)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -140,
            right: -60,
            width: 480,
            height: 480,
            borderRadius: 999,
            background: "rgba(77,163,255,0.12)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 180,
            right: 160,
            width: 280,
            height: 280,
            borderRadius: 999,
            background: "rgba(255,159,28,0.10)",
            display: "flex",
          }}
        />

        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "56px 64px",
            height: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 999,
                background: OG.mint,
                display: "flex",
              }}
            />
            <div
              style={{
                display: "flex",
                fontSize: 28,
                fontWeight: 600,
                letterSpacing: -0.5,
              }}
            >
              whocodedmore
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div
              style={{
                display: "flex",
                fontSize: 64,
                fontWeight: 600,
                letterSpacing: -1.5,
                lineHeight: 1.05,
              }}
            >
              Who coded more?
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 28,
                color: OG.muted,
                maxWidth: 920,
                lineHeight: 1.35,
              }}
            >
              Track tokens burned, water used, and lines of code. Climb the
              leaderboard.
            </div>
          </div>

          <div style={{ display: "flex", gap: 18 }}>
            <Pill
              label="Tokens burned"
              accent={OG.tokens}
              glow="rgba(255,159,28,0.22)"
            />
            <Pill
              label="Water used"
              accent={OG.water}
              glow="rgba(77,163,255,0.22)"
            />
            <Pill
              label="Lines of code"
              accent={OG.mint}
              glow="rgba(61,255,181,0.22)"
            />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 22,
                color: OG.muted,
                fontFamily: "ui-monospace, monospace",
              }}
            >
              whocodedmore.com
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 20,
                color: OG.mint,
                fontFamily: "ui-monospace, monospace",
              }}
            >
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  background: OG.mint,
                  display: "flex",
                }}
              />
              go up the board
            </div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE }
  );
}

function Pill({
  label,
  accent,
  glow,
}: {
  label: string;
  accent: string;
  glow: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "16px 22px",
        border: `1px solid ${accent}55`,
        background: glow,
        borderRadius: 4,
      }}
    >
      <div
        style={{
          width: 12,
          height: 12,
          borderRadius: 999,
          background: accent,
          display: "flex",
          boxShadow: `0 0 18px ${accent}`,
        }}
      />
      <div
        style={{
          display: "flex",
          fontSize: 22,
          fontWeight: 500,
          color: accent,
        }}
      >
        {label}
      </div>
    </div>
  );
}
