import { ImageResponse } from "next/og";
import { getProfileByHandle } from "@/lib/leaderboard";
import { litersFromTokens } from "@/lib/site";
import {
  fmtCompact,
  fmtLitersOg,
  logoDataUrl,
  OG,
  OG_SIZE,
} from "@/lib/og-theme";

export const runtime = "nodejs";
export const alt = "whocodedmore profile card";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function ProfileOpenGraphImage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const data = await getProfileByHandle(handle);

  if (!data) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: OG.bg,
            color: OG.muted,
            fontSize: 36,
          }}
        >
          Profile not found
        </div>
      ),
      { ...OG_SIZE }
    );
  }

  const { profile, rank, totalDevs, topShare } = data;
  const tokens = Number(profile.ai_tokens) || 0;
  const spend = Number(profile.ai_estimated_cost) || 0;
  const water =
    Number(profile.water_liters) > 0
      ? Number(profile.water_liters)
      : litersFromTokens(tokens);
  const avatar =
    profile.avatar_url ||
    `https://avatars.githubusercontent.com/${profile.handle}`;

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
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage:
              "linear-gradient(rgba(28,28,28,0.85) 1px, transparent 1px), linear-gradient(90deg, rgba(28,28,28,0.85) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            opacity: 0.4,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: -100,
            right: -40,
            width: 380,
            height: 380,
            borderRadius: 999,
            background: "rgba(61,255,181,0.12)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -120,
            left: -40,
            width: 360,
            height: 360,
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
            padding: "48px 56px",
            height: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={avatar}
                width={88}
                height={88}
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 8,
                  border: `1px solid ${OG.line}`,
                  objectFit: "cover",
                }}
              />
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 18,
                    color: OG.muted,
                    fontFamily: "ui-monospace, monospace",
                  }}
                >
                  {logoDataUrl() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoDataUrl()}
                      width={22}
                      height={22}
                      alt=""
                      style={{ objectFit: "contain" }}
                    />
                  ) : null}
                  whocodedmore
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: 44,
                    fontWeight: 600,
                    letterSpacing: -1,
                  }}
                >
                  @{profile.handle}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: 22,
                    color: OG.mint,
                    fontFamily: "ui-monospace, monospace",
                  }}
                >
                  #{rank}
                  <span style={{ color: OG.muted, marginLeft: 10 }}>
                    of {fmtCompact(totalDevs)}
                  </span>
                </div>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", fontSize: 16, color: OG.muted }}>
                Top language
              </div>
              <div style={{ display: "flex", fontSize: 24, color: OG.white }}>
                {profile.top_language || "-"}
                {topShare ? ` ${topShare}%` : ""}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 16 }}>
            <Stat
              label="Lines of code"
              value={fmtCompact(profile.total_lines || 0)}
              color={OG.mint}
            />
            <Stat
              label="Tokens burned"
              value={tokens > 0 ? fmtCompact(tokens) : "-"}
              color={OG.tokens}
            />
            <Stat
              label="Water used"
              value={fmtLitersOg(water)}
              color={OG.water}
            />
            <Stat
              label="Spend"
              value={spend > 0 ? `$${fmtCompact(spend)}` : "-"}
              color={OG.tokens}
            />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 20,
                color: OG.muted,
                fontFamily: "ui-monospace, monospace",
              }}
            >
              whocodedmore.com/u/{profile.handle}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 18,
                color: OG.mint,
              }}
            >
              Climb the leaderboard
            </div>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE }
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        flex: 1,
        padding: "20px 22px",
        border: `1px solid ${OG.line}`,
        background: "rgba(10,10,10,0.85)",
        borderRadius: 4,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 16,
          color: OG.muted,
          textTransform: "uppercase",
          letterSpacing: 1.5,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: color,
            display: "flex",
            boxShadow: `0 0 14px ${color}`,
          }}
        />
        {label}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 36,
          fontWeight: 600,
          color,
          fontFamily: "ui-monospace, monospace",
        }}
      >
        {value}
      </div>
    </div>
  );
}
