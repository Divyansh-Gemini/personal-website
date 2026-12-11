"use client";

import { PORTFOLIO_MEDIA_BUCKET } from "@/lib/supabase/config";

const BUCKET_PUBLIC_MARKER = `/storage/v1/object/public/${PORTFOLIO_MEDIA_BUCKET}/`;

function isManagedCleanupTarget(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("/")
  ) {
    return false;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.includes(BUCKET_PUBLIC_MARKER);
  }
  return true;
}

/**
 * Requests deletion of one or more unused uploaded images from Supabase Storage.
 * The server verifies admin auth and ensures only unreferenced objects are deleted.
 */
export async function cleanupUnusedUploads(
  targets: Array<string | null | undefined>,
  options?: { useBeacon?: boolean },
): Promise<void> {
  const validTargets = Array.from(
    new Set(
      targets.filter(
        (target): target is string =>
          typeof target === "string" && isManagedCleanupTarget(target),
      ),
    ),
  );

  if (validTargets.length === 0) return;

  const payload = JSON.stringify({ targets: validTargets });

  if (
    options?.useBeacon &&
    typeof navigator !== "undefined" &&
    typeof navigator.sendBeacon === "function"
  ) {
    const blob = new Blob([payload], { type: "application/json" });
    if (navigator.sendBeacon("/api/admin/upload/cleanup", blob)) {
      return;
    }
  }

  try {
    await fetch("/api/admin/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Best-effort background cleanup; never disrupt the admin UI flow.
  }
}
