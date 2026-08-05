import { NextResponse } from "next/server";
import { getBoardImpact, getLeaderboard } from "@/lib/leaderboard";
import { litersFromTokens } from "@/lib/site";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Lightweight live totals for the landing page tickers. */
export async function GET() {
  try {
    const [board, impact] = await Promise.all([
      getLeaderboard(),
      getBoardImpact(),
    ]);
    const water =
      impact.totalWater > 0
        ? impact.totalWater
        : litersFromTokens(impact.totalTokens);
    return NextResponse.json(
      {
        lines: board.totalLines || 0,
        devs: board.totalDevs || 0,
        tokens: impact.totalTokens || 0,
        spend: impact.totalSpend || 0,
        water,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { lines: 0, devs: 0, tokens: 0, spend: 0, water: 0 },
      { status: 200 }
    );
  }
}
