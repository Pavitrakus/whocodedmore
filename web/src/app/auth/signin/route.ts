import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Provider = "github" | "google";

export async function POST(request: Request) {
  const supabase = await createClient();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const form = await request.formData().catch(() => null);
  const url = new URL(request.url);
  const next =
    (form?.get("next") as string) || url.searchParams.get("next") || "/app";
  const provider = (url.searchParams.get("provider") ||
    (form?.get("provider") as string) ||
    "github") as Provider;

  if (provider !== "github" && provider !== "google") {
    return NextResponse.redirect(`${origin}/?error=provider`, { status: 302 });
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(
        next.startsWith("/") ? next : "/app"
      )}`,
      scopes: provider === "github" ? "read:user" : undefined,
    },
  });

  if (error || !data.url) {
    return NextResponse.redirect(
      `${origin}/?error=${encodeURIComponent(error?.message || "auth")}`,
      { status: 302 }
    );
  }

  return NextResponse.redirect(data.url, { status: 302 });
}

export async function GET(request: Request) {
  return POST(request);
}
