import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, safeNextPath } from "@/lib/auth-url";
import { ensureProfile } from "@/lib/profile";
import { getActiveBan } from "@/lib/require-ban";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = getSiteUrl(request);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/app");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const profile = await ensureProfile(user);
          if (getActiveBan(profile)) {
            return NextResponse.redirect(`${origin}/banned`);
          }
        }
      } catch {
        /* fall through to next */
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
