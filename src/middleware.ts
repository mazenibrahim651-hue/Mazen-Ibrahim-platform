import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);

  // ---- Language routing: /en/* is served by the same pages in English ----
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const target = request.nextUrl.clone();
    target.pathname = pathname === "/en" ? "/" : pathname.slice(3);
    if (target.pathname.startsWith("/admin") || target.pathname.startsWith("/api")) {
      return NextResponse.redirect(new URL(target.pathname, request.url));
    }
    requestHeaders.set("x-lang", "en");
    requestHeaders.set("x-pathname", target.pathname);
    return NextResponse.rewrite(target, { request: { headers: requestHeaders } });
  }

  requestHeaders.set("x-lang", pathname.startsWith("/admin") ? "en" : "ar");
  requestHeaders.set("x-pathname", pathname);

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  // ---- Admin: refresh the Supabase session and require a signed-in user ----
  let response = NextResponse.next({ request: { headers: requestHeaders } });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) {
    // Not configured: only the login page (which explains the situation) is reachable.
    if (pathname !== "/admin/login") return NextResponse.redirect(new URL("/admin/login", request.url));
    return response;
  }

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(toSet) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: { headers: requestHeaders } });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && pathname !== "/admin/login") {
    const login = new URL("/admin/login", request.url);
    return NextResponse.redirect(login);
  }
  if (user && (pathname === "/admin" || pathname === "/admin/login")) {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)"],
};
