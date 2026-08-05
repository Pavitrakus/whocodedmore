import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CopyCode } from "@/components/CopyCode";

export const dynamic = "force-dynamic";

function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

export default async function CliAuthPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/signin?next=/cli/auth");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    redirect("/auth/signin?next=/cli/auth");
  }

  const admin = createAdminClient();

  const meta = user.user_metadata || {};
  const handle = String(
    meta.user_name ||
      meta.preferred_username ||
      user.email?.split("@")[0] ||
      `dev_${user.id.slice(0, 8)}`
  ).toLowerCase();

  await admin.from("profiles").upsert(
    {
      id: user.id,
      handle,
      github_id: meta.provider_id || meta.sub || null,
      avatar_url: meta.avatar_url || null,
      display_name: meta.full_name || meta.name || handle,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  const code = randomCode();
  const { error } = await admin.from("cli_auth_codes").insert({
    code,
    user_id: user.id,
    access_token: session.access_token,
    refresh_token: session.refresh_token || "",
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  });

  if (error) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 pb-20">
        <h1 className="font-display text-2xl font-semibold text-white">
          Couldn&apos;t create a login code
        </h1>
        <p className="mt-3 text-sm text-[var(--muted)]">{error.message}</p>
        <p className="mt-4 text-sm text-[var(--muted)]">
          Refresh this page to try again.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 pb-20">
      <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)]">
        cli login
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-white">
        Paste this code in your terminal
      </h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        Expires in 10 minutes. Don&apos;t refresh after copying — grab a fresh
        code if it fails.
      </p>
      <div className="mt-8">
        <CopyCode code={code} />
      </div>
    </main>
  );
}
