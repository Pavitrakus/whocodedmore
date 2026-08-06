import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  AVATAR_GITHUB,
  AVATAR_OPTIONS,
  avatarUrlForId,
} from "@/lib/avatars";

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

  const body = (await req.json().catch(() => ({}))) as { avatarId?: string };
  const avatarId = String(body.avatarId || "");
  const allowed = new Set<string>([
    AVATAR_GITHUB,
    ...AVATAR_OPTIONS.map((a) => a.id),
  ]);
  if (!allowed.has(avatarId)) {
    return NextResponse.json({ error: "Invalid avatar" }, { status: 400 });
  }

  const meta = user.user_metadata || {};
  const ghAvatar = (meta.avatar_url as string) || null;
  const avatar_url = avatarUrlForId(avatarId, ghAvatar);

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({
      avatar_url,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, avatar_url });
}
