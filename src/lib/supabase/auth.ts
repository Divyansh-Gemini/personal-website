import "server-only";

import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createServerSupabaseClient,
  type TypedSupabaseClient,
} from "@/lib/supabase/server";

export type AdminAuthResult =
  | {
      ok: true;
      supabase: TypedSupabaseClient;
      user: User;
    }
  | {
      ok: false;
      reason: "unconfigured" | "unauthenticated" | "forbidden";
      error: string;
    };

/**
 * Verifies both Supabase Auth session validity (via getUser, not getSession)
 * AND explicit administrator membership via the `is_admin()` Postgres RPC.
 */
export async function verifyAdminSession(): Promise<AdminAuthResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      reason: "unconfigured",
      error:
        "Supabase environment variables are not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      reason: "unauthenticated",
      error: "Please sign in to access the admin dashboard.",
    };
  }

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");

  if (adminError || !isAdmin) {
    return {
      ok: false,
      reason: "forbidden",
      error: "Your account is not authorized for administrator access.",
    };
  }

  return { ok: true, supabase, user };
}

/**
 * Server Component guard for `/admin/(dashboard)` layouts & pages.
 * Always fails closed and redirects unauthenticated or non-admin visitors to `/admin/login`.
 */
export async function requireAdminOrRedirect(): Promise<void> {
  const auth = await verifyAdminSession();
  if (!auth.ok) {
    redirect("/admin/login");
  }
}
