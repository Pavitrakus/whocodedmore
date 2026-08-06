import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isHandleManuallyBanned } from "@/lib/bans";

function handleFromMeta(user: {
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}): string {
  const meta = user.user_metadata || {};
  return String(
    meta.user_name ||
      meta.preferred_username ||
      user.email?.split("@")[0] ||
      ""
  )
    .trim()
    .toLowerCase();
}

export async function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", request.nextUrl.pathname);

  let supabaseResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request: { headers: requestHeaders },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;

  if (user) {
    const handle = handleFromMeta(user);
    if (handle && isHandleManuallyBanned(handle)) {
      const stay =
        path === "/banned" ||
        path.startsWith("/auth/signout") ||
        path.startsWith("/auth/callback") ||
        path.startsWith("/api/");

      if (!stay) {
        const url = request.nextUrl.clone();
        url.pathname = "/banned";
        url.search = "";
        const redirect = NextResponse.redirect(url);
        cookiesToCopy(supabaseResponse, redirect);
        return redirect;
      }
    }
  }

  return supabaseResponse;
}

function cookiesToCopy(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((c) => {
    to.cookies.set(c.name, c.value);
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
