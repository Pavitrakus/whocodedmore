import { NextResponse } from "next/server";
import { getProfileByHandle } from "@/lib/leaderboard";
import { formatLines } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const handle = searchParams.get("handle");
  const format = searchParams.get("format") || "wide";

  if (!handle) {
    return NextResponse.json({ error: "handle required" }, { status: 400 });
  }

  const data = await getProfileByHandle(handle);
  if (!data) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const w = format === "square" ? 1080 : 1200;
  const h = format === "square" ? 1080 : 630;
  const { profile, rank, totalDevs, topShare } = data;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="#070708"/>
  <rect width="100%" height="100%" fill="url(#grid)"/>
  <circle cx="${w * 0.15}" cy="0" r="220" fill="rgba(61,255,181,0.08)"/>
  <text x="64" y="80" fill="#a1a1aa" font-family="ui-monospace,monospace" font-size="18">whocodedmore</text>
  <text x="64" y="140" fill="#ffffff" font-family="ui-sans-serif,system-ui,sans-serif" font-size="36" font-weight="600">@${escapeXml(profile.handle)}</text>
  <text x="64" y="260" fill="#a1a1aa" font-family="ui-sans-serif,system-ui,sans-serif" font-size="20" letter-spacing="3">TOTAL LINES WRITTEN</text>
  <text x="64" y="340" fill="#ffffff" font-family="ui-monospace,monospace" font-size="72" font-weight="700">${formatLines(profile.total_lines)}</text>
  <text x="64" y="410" fill="#3DFFB5" font-family="ui-monospace,monospace" font-size="32">#${rank} <tspan fill="#a1a1aa">of ${formatLines(totalDevs)}</tspan></text>
  <text x="64" y="480" fill="#a1a1aa" font-family="ui-sans-serif,system-ui,sans-serif" font-size="22">Top language: <tspan fill="#ffffff">${escapeXml(profile.top_language || "—")}${topShare ? ` (${topShare}%)` : ""}</tspan></text>
  <text x="64" y="${h - 48}" fill="#a1a1aa" font-family="ui-monospace,monospace" font-size="18">whocodedmore.com/u/${escapeXml(profile.handle)}</text>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=60",
      "Content-Disposition": `inline; filename="whocodedmore-${handle}.svg"`,
    },
  });
}

function escapeXml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
