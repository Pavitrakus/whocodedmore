import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CliAuthAtmosphere,
  CliAuthTicker,
  CliLoginCode,
} from "@/components/CliAuthExperience";
import { Mark } from "@/components/Mark";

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
  const avatarUrl = (meta.avatar_url as string) || null;

  await admin.from("profiles").upsert(
    {
      id: user.id,
      handle,
      github_id: meta.provider_id || meta.sub || null,
      avatar_url: avatarUrl,
      display_name: meta.full_name || meta.name || handle,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  const { getActiveBan } = await import("@/lib/bans");
  const ban = getActiveBan({ handle });
  if (ban) {
    redirect("/banned");
  }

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
      <main className="relative flex min-h-[calc(100dvh-3.5rem)] flex-1 flex-col items-center justify-center overflow-hidden px-5">
        <CliAuthAtmosphere />
        <div className="relative z-10 max-w-md text-center">
          <Mark className="mx-auto h-14 w-14" />
          <h1
            className="mt-6 text-3xl font-semibold tracking-tight text-white"
            style={{ fontFamily: "var(--font-cli-display), var(--font-sans)" }}
          >
            Couldn&apos;t mint a code
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
            {error.message}
          </p>
          <Link
            href="/cli/auth"
            className="btn-white mt-8 inline-flex !h-11 px-5"
          >
            Try again
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-[calc(100dvh-3.5rem)] w-full min-w-0 flex-1 flex-col overflow-hidden">
      <CliAuthAtmosphere />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8 sm:py-14">
        {/* Brand first — logo + name as the hero signal */}
        <div className="cli-auth-rise flex flex-col items-center text-center">
          <Mark className="h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]" />
          <p
            className="mt-5 text-[clamp(1.75rem,5vw,2.6rem)] font-bold leading-none tracking-[-0.03em] text-white"
            style={{ fontFamily: "var(--font-cli-display), var(--font-sans)" }}
          >
            whocodedmore
          </p>
          <div className="mt-4">
            <CliAuthTicker />
          </div>
        </div>

        <div className="cli-auth-rise-delay mt-10 max-w-lg text-center sm:mt-12">
          <h1
            className="text-[clamp(1.35rem,3.6vw,1.85rem)] font-semibold leading-[1.2] tracking-[-0.02em] text-white"
            style={{ fontFamily: "var(--font-cli-display), var(--font-sans)" }}
          >
            Paste this in your terminal
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--muted)]">
            One breath. One code. Then water, tokens, and lines hit the board.
          </p>
        </div>

        <div className="cli-auth-rise-late mt-10 w-full sm:mt-12">
          <CliLoginCode code={code} />
        </div>

        <div className="cli-auth-rise-late mt-10 flex flex-col items-center gap-3 text-center sm:mt-12">
          <div className="flex items-center gap-2.5 text-[13px] text-[var(--muted)]">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt=""
                className="h-6 w-6 rounded-full border border-white/10 object-cover"
              />
            ) : null}
            <span>
              synced as{" "}
              <span className="font-mono text-white/85">@{handle}</span>
            </span>
          </div>
          <p className="max-w-sm text-[12px] leading-relaxed text-[var(--muted)]/80">
            Expires in 10 minutes · don&apos;t refresh after copying · if it
            fails, open this page again for a fresh code
          </p>
        </div>
      </div>
    </main>
  );
}
