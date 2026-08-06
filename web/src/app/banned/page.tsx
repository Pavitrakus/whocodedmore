import { redirect } from "next/navigation";
import { BanScreen } from "@/components/BanScreen";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";
import { getActiveBan } from "@/lib/bans";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Banned",
  robots: { index: false, follow: false },
};

export default async function BannedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await ensureProfile(user);
  const ban = getActiveBan(profile);
  if (!ban) redirect("/app");

  return <BanScreen ban={ban} />;
}
