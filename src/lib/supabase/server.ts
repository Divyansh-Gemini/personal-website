import "server-only";

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  getSupabaseAnonKey,
  getSupabaseUrl,
  requireSupabasePublicConfig,
} from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/types";

export type TypedSupabaseClient = SupabaseClient<Database>;

/**
 * Stateless public Supabase client (anon key, no cookie access).
 * Safe to use inside cached/static public portfolio Server Components
 * and `generateStaticParams` without opting routes out of static/ISR caching.
 */
export function createPublicSupabaseClient(): TypedSupabaseClient | null {
  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  if (!url || !anonKey) {
    return null;
  }

  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Request-scoped cookie-bound Supabase SSR client for admin pages,
 * Server Actions, and protected Route Handlers.
 */
export async function createServerSupabaseClient(): Promise<TypedSupabaseClient> {
  const { url, anonKey } = requireSupabasePublicConfig();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component where mutating response cookies is not allowed.
          // Session refresh is handled by src/proxy.ts.
        }
      },
    },
  });
}
