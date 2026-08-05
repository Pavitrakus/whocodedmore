"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function completeOnboarding(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const bio = String(formData.get("bio") || "").slice(0, 160);
  const admin = createAdminClient();
  await admin
    .from("profiles")
    .update({
      bio: bio || null,
      onboarded_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  redirect("/app");
}

export async function followUser(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const followingId = String(formData.get("following_id") || "");
  if (!followingId || followingId === user.id) return;

  const admin = createAdminClient();
  await admin.from("follows").upsert({
    follower_id: user.id,
    following_id: followingId,
  });
}

export async function unfollowUser(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const followingId = String(formData.get("following_id") || "");
  const admin = createAdminClient();
  await admin
    .from("follows")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", followingId);
}

export async function sendMessage(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const toId = String(formData.get("to_id") || "");
  const body = String(formData.get("body") || "").trim().slice(0, 2000);
  if (!toId || !body || toId === user.id) return;

  const admin = createAdminClient();
  await admin.from("messages").insert({
    from_id: user.id,
    to_id: toId,
    body,
  });
}

export async function deleteAccount() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const admin = createAdminClient();
  // Cascading FKs should wipe profile rows; remove auth user last
  await admin.from("messages").delete().or(`from_id.eq.${user.id},to_id.eq.${user.id}`);
  await admin.from("follows").delete().or(`follower_id.eq.${user.id},following_id.eq.${user.id}`);
  await admin.from("syncs").delete().eq("user_id", user.id);
  await admin.from("profiles").delete().eq("id", user.id);
  await admin.auth.admin.deleteUser(user.id);
  await supabase.auth.signOut();
  redirect("/");
}
