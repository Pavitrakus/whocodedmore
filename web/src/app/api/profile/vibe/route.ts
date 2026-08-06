import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { VIBES, type VibeId } from "@/lib/avatars";

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { rejectIfBannedUser } = await import("@/lib/ban-gate");
  const blocked = rejectIfBannedUser(user);
  if (blocked) return blocked;

  const body = (await req.json().catch(() => ({}))) as { vibe?: string | null };
  const vibe = body.vibe;
  if (vibe !== null && vibe !== undefined && vibe !== "") {
    if (!VIBES.some((v) => v.id === vibe)) {
      return NextResponse.json({ error: "Invalid vibe" }, { status: 400 });
    }
  }

  const bio =
    vibe && VIBES.some((v) => v.id === vibe)
      ? `vibe:${vibe as VibeId}`
      : null;

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ bio, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, bio });
}
