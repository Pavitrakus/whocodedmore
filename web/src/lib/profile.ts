import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

export type AppProfile = Profile & {
  streak_current: number;
  streak_best: number;
  onboarded_at: string | null;
  ai_tokens: number;
  ai_estimated_cost: number;
  water_liters?: number;
  ai_sources?: unknown;
  scan_files?: number;
  scan_skipped?: number;
  scan_integrity?: string | null;
  bio: string | null;
};

export async function ensureProfile(user: User): Promise<AppProfile> {
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) return existing as AppProfile;

  const meta = user.user_metadata || {};
  const handle = String(
    meta.user_name ||
      meta.preferred_username ||
      user.email?.split("@")[0] ||
      `dev_${user.id.slice(0, 8)}`
  ).toLowerCase();

  await admin.from("profiles").upsert({
    id: user.id,
    handle,
    avatar_url: meta.avatar_url,
    display_name: meta.full_name || meta.name || handle,
    github_id: meta.provider_id || meta.sub || null,
  });

  const { data } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return data as AppProfile;
}
