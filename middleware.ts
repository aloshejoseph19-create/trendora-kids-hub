import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { Database } from "@/lib/supabase/types";

function redirectPreservingCookies(
  targetUrl: URL,
  sourceResponse: NextResponse
): NextResponse {
  const redirectResponse = NextResponse.redirect(targetUrl);
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isConfigured = Boolean(
    url &&
    anonKey &&
    !url.includes("your-project-id") &&
    !url.includes("placeholder") &&
    !anonKey.includes("your-anon-key") &&
    !anonKey.includes("placeholder")
  );

  const pathname = request.nextUrl.pathname;
  const isLoginPage = pathname === "/admin/login";

  // Only protect admin routes
  if (!pathname.startsWith("/admin")) {
    return response;
  }

  // 1. LIVE SUPABASE AUTHENTICATION & ROLE VERIFICATION
  if (isConfigured) {
    const supabase = createServerClient<Database>(url!, anonKey!, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    // Cryptographically verify the session token with Supabase Auth server
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    // A. Unauthenticated user trying to access protected admin pages
    if ((!user || authError) && !isLoginPage) {
      const redirectUrl = new URL("/admin/login", request.url);
      redirectUrl.searchParams.set("redirect", pathname);
      return redirectPreservingCookies(redirectUrl, response);
    }

    // B. Authenticated user
    if (user && !authError) {
      // Query the database to verify genuine admin role from public.admin_profiles
      const { data: profile, error: profileError } = await supabase
        .from("admin_profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      const allowedRoles = ["owner", "admin", "editor"];
      const hasAdminRole =
        !profileError && Boolean(profile && allowedRoles.includes(profile.role));

      // If user lacks admin privileges in the database (e.g. normal customer account)
      if (!hasAdminRole) {
        if (!isLoginPage) {
          const redirectUrl = new URL("/admin/login", request.url);
          redirectUrl.searchParams.set("error", "unauthorized");
          return redirectPreservingCookies(redirectUrl, response);
        }
        return response;
      }

      // If already logged in as valid admin and visiting /admin/login, redirect to /admin
      if (isLoginPage) {
        return redirectPreservingCookies(new URL("/admin", request.url), response);
      }
    }

    return response;
  }

  // 2. FAIL CLOSED IN PRODUCTION IF SUPABASE IS NOT CONFIGURED
  if (process.env.NODE_ENV === "production") {
    if (!isLoginPage) {
      const redirectUrl = new URL("/admin/login", request.url);
      redirectUrl.searchParams.set("error", "unconfigured");
      return redirectPreservingCookies(redirectUrl, response);
    }
    return response;
  }

  // 3. LOCAL DEVELOPMENT PREVIEW GUARD (strictly non-production when Supabase env vars are absent)
  const previewSession = request.cookies.get("trendora_admin_preview_session")?.value;
  const hasPreviewAuth = previewSession === "trendora_preview_dev_verified_v1";

  if (!hasPreviewAuth && !isLoginPage) {
    const redirectUrl = new URL("/admin/login", request.url);
    redirectUrl.searchParams.set("redirect", pathname);
    return redirectPreservingCookies(redirectUrl, response);
  }

  if (hasPreviewAuth && isLoginPage) {
    return redirectPreservingCookies(new URL("/admin", request.url), response);
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
