import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const host = (request.headers.get("host") || "").toLowerCase();
  const pathname = request.nextUrl.pathname;

  // Subdomain routing support for production:
  // apply.triwiilow.in -> /apply or /c/...
  // intern.triwiilow.in -> /intern/... or /dashboard/...
  // admin.triwiilow.in -> /admin/...
  if (host.startsWith("apply.") && pathname === "/") {
    return NextResponse.rewrite(new URL("/apply", request.url));
  }
  if (host.startsWith("intern.") && pathname === "/") {
    return NextResponse.rewrite(new URL("/intern/login", request.url));
  }
  if (host.startsWith("admin.") && pathname === "/") {
    return NextResponse.rewrite(new URL("/admin", request.url));
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const isNoIndexRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/intern") ||
    pathname.startsWith("/apply") ||
    pathname.startsWith("/c/") ||
    pathname.startsWith("/pay");

  if (isNoIndexRoute) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  const isProtectedPortal =
    pathname.startsWith("/dashboard") ||
    (pathname.startsWith("/intern") &&
      pathname !== "/intern/login" &&
      pathname !== "/intern/activate" &&
      pathname !== "/intern/forgot-password" &&
      pathname !== "/intern/reset-password") ||
    (pathname.startsWith("/admin") && pathname !== "/admin/login");

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes("your-project-ref")) {
    if (isProtectedPortal) {
      const loginPath = pathname.startsWith("/admin") ? "/admin/login" : "/intern/login";
      const loginUrl = new URL(loginPath, request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        if (isNoIndexRoute) {
          response.headers.set("X-Robots-Tag", "noindex, nofollow");
        }
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtectedPortal && !user) {
    const loginPath = pathname.startsWith("/admin") ? "/admin/login" : "/intern/login";
    const loginUrl = new URL(loginPath, request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
