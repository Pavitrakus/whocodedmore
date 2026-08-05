import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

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

  await admin
    .from("cli_auth_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("code", code);

  const { data: profile } = await admin
    .from("profiles")
    .select("handle")
    .eq("id", data.user_id)
    .maybeSingle();

  return NextResponse.json({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    handle: profile?.handle,
  });
}
