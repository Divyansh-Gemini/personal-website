import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/types";

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isLoginRoute = pathname === "/admin/login";
  const isAdminApi = pathname.startsWith("/api/admin");

  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  // Fail closed: never allow access to admin routes if Supabase is not configured.
  if (!url || !anonKey) {
    if (isLoginRoute) {
      return NextResponse.next();
    }
    if (isAdminApi) {
      return NextResponse.json(
        { ok: false, error: "Supabase authentication is not configured." },
        { status: 503 },
      );
    }
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const { data } = await supabase.rpc("is_admin");
    isAdmin = Boolean(data);
  }

  if (isLoginRoute) {
    if (isAdmin) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return response;
  }

  if (!user || !isAdmin) {
    if (isAdminApi) {
      return NextResponse.json(
        { ok: false, error: "Administrator authentication required." },
        { status: user ? 403 : 401 },
      );
    }

    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
