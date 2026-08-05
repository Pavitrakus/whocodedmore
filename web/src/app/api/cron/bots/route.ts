import { NextResponse } from "next/server";
import { syncBots } from "@/lib/sync-bots";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") || "";
  return header === `Bearer ${secret}`;
}

/** Daily bot refresh — Vercel Cron + manual trigger with CRON_SECRET. */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const out = await syncBots();
  return NextResponse.json({ ok: true, ...out });
}

export async function POST(req: Request) {
  return GET(req);
}
