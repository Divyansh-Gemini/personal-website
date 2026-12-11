"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { cleanupUnusedUploads } from "@/lib/media/client";

export interface PendingUploadTracker {
  /** Records a newly uploaded image URL/path that has not yet been saved to the DB. */
  trackUpload: (target: string) => void;
  /**
   * Immediately deletes a single target ONLY if it was uploaded in the current
   * unsaved session (leaves already-saved DB images untouched until form save).
   */
  discardTarget: (target: string | null | undefined) => void;
  /** Deletes all unsaved uploads tracked in the current session (e.g. on cancel). */
  discardAll: () => void;
  /**
   * Marks the saved URL as committed to the DB and cleans up any remaining
   * unused draft uploads from the session.
   */
  commitSaved: (savedUrl?: string | null) => void;
}

/**
 * Tracks newly uploaded images for an admin form or dialog so that replacing an
 * image, removing a draft image, cancelling creation/editing, or leaving the
 * page deletes unused objects from Supabase Storage without touching saved records.
 */
export function usePendingUploads(): PendingUploadTracker {
  const pendingRef = useRef<Set<string>>(new Set());

  const trackUpload = useCallback((target: string) => {
    const trimmed = target.trim();
    if (!trimmed) return;
    pendingRef.current.add(trimmed);
  }, []);

  const discardTarget = useCallback((target: string | null | undefined) => {
    const trimmed = target?.trim();
    if (!trimmed) return;
    if (!pendingRef.current.has(trimmed)) return;
    pendingRef.current.delete(trimmed);
    void cleanupUnusedUploads([trimmed]);
  }, []);

  const discardAll = useCallback(() => {
    if (pendingRef.current.size === 0) return;
    const targets = Array.from(pendingRef.current);
    pendingRef.current.clear();
    void cleanupUnusedUploads(targets);
  }, []);

  const commitSaved = useCallback((savedUrl?: string | null) => {
    const trimmedSaved = savedUrl?.trim();
    if (trimmedSaved) {
      pendingRef.current.delete(trimmedSaved);
    }
    if (pendingRef.current.size === 0) return;
    const leftover = Array.from(pendingRef.current);
    pendingRef.current.clear();
    void cleanupUnusedUploads(leftover);
  }, []);

  useEffect(() => {
    const pendingSet = pendingRef.current;

    function handlePageHide() {
      if (pendingSet.size === 0) return;
      const targets = Array.from(pendingSet);
      pendingSet.clear();
      void cleanupUnusedUploads(targets, { useBeacon: true });
    }

    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      if (pendingSet.size > 0) {
        const targets = Array.from(pendingSet);
        pendingSet.clear();
        void cleanupUnusedUploads(targets);
      }
    };
  }, []);

  return useMemo(
    () => ({
      trackUpload,
      discardTarget,
      discardAll,
      commitSaved,
    }),
    [trackUpload, discardTarget, discardAll, commitSaved],
  );
}
