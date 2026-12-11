import "server-only";

import { revalidatePath } from "next/cache";
import type { User } from "@supabase/supabase-js";
import { verifyAdminSession } from "@/lib/supabase/auth";
import type { TypedSupabaseClient } from "@/lib/supabase/server";
import type { CaptureDatePrecision } from "@/types/portfolio";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export type RevalidateScope =
  | "all"
  | "sections"
  | "settings"
  | "hero"
  | "experience"
  | "education"
  | "projects"
  | "photography"
  | "achievements"
  | "messages";

export function revalidatePortfolio(scopes: RevalidateScope[]): void {
  const unique = new Set(scopes);
  const all = unique.has("all");

  if (
    all ||
    unique.has("sections") ||
    unique.has("settings") ||
    unique.has("hero") ||
    unique.has("experience") ||
    unique.has("education") ||
    unique.has("projects") ||
    unique.has("photography") ||
    unique.has("achievements")
  ) {
    revalidatePath("/", "layout");
    revalidatePath("/");
  }

  if (all || unique.has("sections") || unique.has("settings") || unique.has("projects")) {
    revalidatePath("/projects");
  }

  if (all || unique.has("sections") || unique.has("settings") || unique.has("photography")) {
    revalidatePath("/photography");
    revalidatePath("/photography/[id]", "page");
  }

  // Admin routes
  revalidatePath("/admin", "layout");
  revalidatePath("/admin");

  if (all || unique.has("settings")) revalidatePath("/admin/settings");
  if (all || unique.has("hero")) revalidatePath("/admin/hero");
  if (all || unique.has("experience")) revalidatePath("/admin/experience");
  if (all || unique.has("education")) revalidatePath("/admin/education");
  if (all || unique.has("projects")) revalidatePath("/admin/projects");
  if (all || unique.has("photography")) revalidatePath("/admin/photography");
  if (all || unique.has("achievements")) revalidatePath("/admin/achievements");
  if (all || unique.has("messages")) revalidatePath("/admin/messages");
}

export function normalizeOptionalText(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

export function isValidHttpUrl(value: string): boolean {
  return /^https?:\/\/.+/i.test(value.trim());
}

export function normalizeIsoDate(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}$/.test(trimmed)) {
    return `${trimmed}-01`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export type ParsedPartialIsoDate =
  | { valid: true; date: string | null; precision: CaptureDatePrecision | null }
  | { valid: false };

/**
 * Parses an optional partial ISO date supporting:
 * - "YYYY"       -> { date: "YYYY-01-01", precision: "year" }
 * - "YYYY-MM"    -> { date: "YYYY-MM-01", precision: "month" }
 * - "YYYY-MM-DD" -> { date: "YYYY-MM-DD", precision: "day" }
 */
export function parsePartialIsoDate(
  value: string | null | undefined,
): ParsedPartialIsoDate {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) {
    return { valid: true, date: null, precision: null };
  }

  const yearMatch = /^(\d{4})$/.exec(trimmed);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    if (year < 1000 || year > 9999) return { valid: false };
    return { valid: true, date: `${yearMatch[1]}-01-01`, precision: "year" };
  }

  const monthMatch = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (monthMatch) {
    const year = Number(monthMatch[1]);
    const month = Number(monthMatch[2]);
    if (year < 1000 || year > 9999 || month < 1 || month > 12) {
      return { valid: false };
    }
    return {
      valid: true,
      date: `${monthMatch[1]}-${monthMatch[2]}-01`,
      precision: "month",
    };
  }

  const dayMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dayMatch) {
    const year = Number(dayMatch[1]);
    const month = Number(dayMatch[2]);
    const day = Number(dayMatch[3]);
    if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
      return { valid: false };
    }
    const candidate = new Date(Date.UTC(year, month - 1, day));
    if (
      candidate.getUTCFullYear() !== year ||
      candidate.getUTCMonth() !== month - 1 ||
      candidate.getUTCDate() !== day
    ) {
      return { valid: false };
    }
    return { valid: true, date: trimmed, precision: "day" };
  }

  return { valid: false };
}

export function isUuid(value: string | null | undefined): boolean {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        value,
      ),
  );
}

/**
 * Reusable server-action wrapper that enforces admin auth & RLS execution
 * and translates unexpected/database errors into safe, user-facing results.
 */
export async function withAdminAction<T>(
  handler: (
    supabase: TypedSupabaseClient,
    user: User,
  ) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  const auth = await verifyAdminSession();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  try {
    return await handler(auth.supabase, auth.user);
  } catch (error) {
    console.error("[admin-action] Unhandled error:", error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "An unexpected error occurred. Please try again.",
    };
  }
}
