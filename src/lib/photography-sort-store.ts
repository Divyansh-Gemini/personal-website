"use client";

import {useCallback, useSyncExternalStore} from "react";
import type {PhotoDateSortOrder} from "@/lib/formatters";

export const PUBLIC_PHOTO_SORT_STORAGE_KEY = "dg:photography-sort";
export const ADMIN_PHOTO_SORT_STORAGE_KEY = "dg:admin-photography-sort";

const SORT_CHANGE_EVENT = "dg-photo-sort-change";

function parseSortOrder(raw: string | null): PhotoDateSortOrder {
    if (raw === "asc" || raw === "most_liked") return raw;
    return "desc";
}

function readSortOrder(storageKey: string): PhotoDateSortOrder {
    if (typeof window === "undefined") return "desc";
    try {
        return parseSortOrder(window.localStorage.getItem(storageKey));
    } catch {
        return "desc";
    }
}

function writeSortOrder(storageKey: string, value: PhotoDateSortOrder): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(storageKey, value);
    } catch {
        // Ignore storage write errors in restricted browsing modes.
    }
    window.dispatchEvent(
        new CustomEvent(SORT_CHANGE_EVENT, {detail: {storageKey}}),
    );
}

function getServerSortOrder(): PhotoDateSortOrder {
    return "desc";
}

/**
 * Persists the selected photography sort order ("desc" | "asc") across page
 * navigations and reloads while staying hydration-safe (SSR defaults to "desc").
 */
export function usePhotoSortOrder(
    storageKey: string = PUBLIC_PHOTO_SORT_STORAGE_KEY,
): [PhotoDateSortOrder, (next: PhotoDateSortOrder) => void] {
    const subscribe = useCallback(
        (callback: () => void) => {
            if (typeof window === "undefined") return () => {};

            function handleStorage(event: StorageEvent) {
                if (event.key === null || event.key === storageKey) {
                    callback();
                }
            }

            function handleCustomEvent(event: Event) {
                const detail = (event as CustomEvent<{ storageKey?: string }>).detail;
                if (!detail?.storageKey || detail.storageKey === storageKey) {
                    callback();
                }
            }

            window.addEventListener("storage", handleStorage);
            window.addEventListener(SORT_CHANGE_EVENT, handleCustomEvent);
            return () => {
                window.removeEventListener("storage", handleStorage);
                window.removeEventListener(SORT_CHANGE_EVENT, handleCustomEvent);
            };
        },
        [storageKey],
    );

    const getSnapshot = useCallback(
        () => readSortOrder(storageKey),
        [storageKey],
    );

    const sortOrder = useSyncExternalStore(
        subscribe,
        getSnapshot,
        getServerSortOrder,
    );

    const setSortOrder = useCallback(
        (next: PhotoDateSortOrder) => {
            writeSortOrder(storageKey, next);
        },
        [storageKey],
    );

    return [sortOrder, setSortOrder];
}
