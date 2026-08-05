import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, safeNextPath } from "@/lib/auth-url";

type Provider = "github" | "google";

export async function POST(request: Request) {
  const supabase = await createClient();
  const origin = getSiteUrl(request);
  const form = await request.formData().catch(() => null);
  const url = new URL(request.url);
  const next = safeNextPath(
    (form?.get("next") as string) || url.searchParams.get("next") || "/app"
  );
  const provider = (url.searchParams.get("provider") ||
    (form?.get("provider") as string) ||
    "github") as Provider;

  if (provider === "google") {
    const n = encodeURIComponent(next);
    return NextResponse.redirect(`${origin}/login/google?next=${n}`, {
      status: 302,
    });
  }

  if (provider !== "github") {
    return NextResponse.redirect(`${origin}/login?error=provider`, {
      status: 302,
    });
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      scopes: "read:user",
    },
  });

  if (error || !data.url) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error?.message || "auth")}`,
      { status: 302 }
    );
  }

  return NextResponse.redirect(data.url, { status: 302 });
}

export async function GET(request: Request) {
  return POST(request);
}
