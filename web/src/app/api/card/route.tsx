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

/** Downloadable / embeddable profile share card (PNG). */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const handle = searchParams.get("handle");
  const format = searchParams.get("format") || "wide";

  if (!handle) {
    return new Response(JSON.stringify({ error: "handle required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const data = await getProfileByHandle(handle);
  if (!data) {
    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const w = format === "square" ? 1080 : OG_SIZE.width;
  const h = format === "square" ? 1080 : OG_SIZE.height;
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

  const image = new ImageResponse(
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
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: format === "square" ? "64px" : "48px 56px",
            height: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatar}
              width={80}
              height={80}
              style={{
                width: 80,
                height: 80,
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
                  fontSize: 16,
                  color: OG.muted,
                  fontFamily: "ui-monospace, monospace",
                }}
              >
                {logoDataUrl() ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoDataUrl()}
                    width={20}
                    height={20}
                    alt=""
                    style={{ objectFit: "contain" }}
                  />
                ) : null}
                whocodedmore
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 40,
                  fontWeight: 600,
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

          <div style={{ display: "flex", gap: 14 }}>
            <Mini
              label="Lines"
              value={fmtCompact(profile.total_lines || 0)}
              color={OG.mint}
            />
            <Mini
              label="Tokens"
              value={tokens > 0 ? fmtCompact(tokens) : "-"}
              color={OG.tokens}
            />
            <Mini label="Water" value={fmtLitersOg(water)} color={OG.water} />
            <Mini
              label="Spend"
              value={spend > 0 ? `$${fmtCompact(spend)}` : "-"}
              color={OG.tokens}
            />
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 18,
              color: OG.muted,
              fontFamily: "ui-monospace, monospace",
            }}
          >
            <div style={{ display: "flex" }}>
              whocodedmore.com/u/{profile.handle}
            </div>
            <div style={{ display: "flex", color: OG.white }}>
              {profile.top_language || "-"}
              {topShare ? ` ${topShare}%` : ""}
            </div>
          </div>
        </div>
      </div>
    ),
    { width: w, height: h }
  );

  const headers = new Headers(image.headers);
  headers.set(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=86400"
  );
  headers.set(
    "Content-Disposition",
    `inline; filename="whocodedmore-${handle}.png"`
  );
  return new Response(image.body, { status: image.status, headers });
}

function Mini({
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
        padding: "18px 20px",
        border: `1px solid ${OG.line}`,
        background: "rgba(10,10,10,0.9)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: 14,
          color: OG.muted,
          textTransform: "uppercase",
          letterSpacing: 1.2,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: 999,
            background: color,
            display: "flex",
          }}
        />
        {label}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 32,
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
