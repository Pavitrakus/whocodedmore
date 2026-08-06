import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { rejectIfBannedUser } = await import("@/lib/ban-gate");
  const blocked = rejectIfBannedUser(user);
  if (blocked) return blocked;

  let payload: { to_id?: string; body?: string };
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const toId = String(payload.to_id || "");
  const body = String(payload.body || "").trim().slice(0, 2000);
  if (!toId || !body || toId === user.id) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("messages")
    .insert({
      from_id: user.id,
      to_id: toId,
      body,
    })
    .select("id, from_id, body, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "insert failed" },
      { status: 500 }
    );
  }

  return NextResponse.json({ message: data });
}
