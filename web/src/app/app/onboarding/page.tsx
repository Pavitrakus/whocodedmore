import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";
import { OnboardingForm } from "@/components/OnboardingForm";

export const metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await ensureProfile(user);
  if (profile.onboarded_at) redirect("/app");

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-16">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--mint)]">
        welcome
      </p>
      <h1 className="mt-2 text-3xl font-medium tracking-tight text-white">
        You&apos;re in, @{profile.handle}
      </h1>
      <p className="mt-3 text-[14px] leading-relaxed text-[var(--muted)]">
        Three beats and you&apos;re on the board. This stays chill — we never
        take your code.
      </p>
      <OnboardingForm handle={profile.handle} bio={profile.bio || ""} />
    </main>
  );
}
