import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getActiveBan } from "@/lib/bans";
import { banJson } from "@/lib/ban-gate";

export async function POST(request: Request) {
  let body: { code?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const code = (body.code || "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: "Missing code" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("cli_auth_codes")
    .select("*")
    .eq("code", code)
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json(
      { error: "Invalid or expired code" },
      { status: 400 }
    );
  }

  let profile: {
    handle?: string | null;
    banned_until?: string | null;
    ban_reason?: string | null;
  } | null = null;

  const withBanCols = await admin
    .from("profiles")
    .select("handle, banned_until, ban_reason")
    .eq("id", data.user_id)
    .maybeSingle();

  if (withBanCols.error) {
    const fallback = await admin
      .from("profiles")
      .select("handle")
      .eq("id", data.user_id)
      .maybeSingle();
    profile = fallback.data;
  } else {
    profile = withBanCols.data;
  }

  const handle = String(profile?.handle || "").toLowerCase();
  const ban = handle
    ? getActiveBan({
        handle,
        banned_until: profile?.banned_until,
        ban_reason: profile?.ban_reason,
      })
    : null;

  // Always burn the one-time code.
  await admin
    .from("cli_auth_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("code", code);

  if (ban) return banJson(ban);

  return NextResponse.json({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    handle: profile?.handle,
  });
}
