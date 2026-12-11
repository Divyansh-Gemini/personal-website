"use client";

import {useCallback, useSyncExternalStore} from "react";

export const LIKED_PHOTOS_STORAGE_KEY = "dg:liked-photos";

interface PhotoLikesSnapshot {
    likedIds: ReadonlySet<string>;
    liveCounts: ReadonlyMap<string, number>;
    pendingIds: ReadonlySet<string>;
}

const SERVER_SNAPSHOT: PhotoLikesSnapshot = {
    likedIds: new Set<string>(),
    liveCounts: new Map<string, number>(),
    pendingIds: new Set<string>(),
};

let initializedClient = false;
let currentSnapshot: PhotoLikesSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function notifyListeners() {
    for (const listener of listeners) {
        listener();
    }
}

function readLikedIdsFromStorage(): Set<string> {
    if (typeof window === "undefined") {
        return new Set<string>();
    }

    try {
        const raw = window.localStorage.getItem(LIKED_PHOTOS_STORAGE_KEY);
        if (!raw) return new Set<string>();
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return new Set<string>();
        return new Set(
            parsed.filter(
                (item): item is string =>
                    typeof item === "string" && item.trim().length > 0,
            ),
        );
    } catch {
        return new Set<string>();
    }
}

function writeLikedIdsToStorage(likedIds: ReadonlySet<string>): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(
            LIKED_PHOTOS_STORAGE_KEY,
            JSON.stringify(Array.from(likedIds)),
        );
    } catch {
        // Ignore storage write errors in restricted browsing modes.
    }
}

function ensureClientInitialized(): PhotoLikesSnapshot {
    if (typeof window === "undefined") {
        return SERVER_SNAPSHOT;
    }

    if (!initializedClient) {
        initializedClient = true;
        currentSnapshot = {
            likedIds: readLikedIdsFromStorage(),
            liveCounts: new Map<string, number>(),
            pendingIds: new Set<string>(),
        };
    }

    return currentSnapshot;
}

function updateSnapshot(next: Partial<PhotoLikesSnapshot>): void {
    const base = ensureClientInitialized();
    currentSnapshot = {
        likedIds: next.likedIds ?? base.likedIds,
        liveCounts: next.liveCounts ?? base.liveCounts,
        pendingIds: next.pendingIds ?? base.pendingIds,
    };
    notifyListeners();
}

function subscribe(callback: () => void): () => void {
    listeners.add(callback);

    if (typeof window === "undefined") {
        return () => {
            listeners.delete(callback);
        };
    }

    function handleStorage(event: StorageEvent) {
        if (event.key === null || event.key === LIKED_PHOTOS_STORAGE_KEY) {
            updateSnapshot({likedIds: readLikedIdsFromStorage()});
        }
    }

    window.addEventListener("storage", handleStorage);
    return () => {
        listeners.delete(callback);
        window.removeEventListener("storage", handleStorage);
    };
}

function getClientSnapshot(): PhotoLikesSnapshot {
    return ensureClientInitialized();
}

function getServerSnapshot(): PhotoLikesSnapshot {
    return SERVER_SNAPSHOT;
}

export async function togglePhotoLike(
    photoId: string,
    fallbackLikesCount: number,
): Promise<boolean> {
    const state = ensureClientInitialized();
    if (state.pendingIds.has(photoId)) {
        return false;
    }

    const wasLiked = state.likedIds.has(photoId);
    const willLike = !wasLiked;
    const action = willLike ? "like" : "unlike";

    const previousCount = state.liveCounts.get(photoId) ?? fallbackLikesCount;
    const optimisticCount = Math.max(0, previousCount + (willLike ? 1 : -1));

    const optimisticLikedIds = new Set(state.likedIds);
    if (willLike) {
        optimisticLikedIds.add(photoId);
    } else {
        optimisticLikedIds.delete(photoId);
    }

    const optimisticCounts = new Map(state.liveCounts);
    optimisticCounts.set(photoId, optimisticCount);

    const nextPending = new Set(state.pendingIds);
    nextPending.add(photoId);

    writeLikedIdsToStorage(optimisticLikedIds);
    updateSnapshot({
        likedIds: optimisticLikedIds,
        liveCounts: optimisticCounts,
        pendingIds: nextPending,
    });

    try {
        const response = await fetch(
            `/api/photos/${encodeURIComponent(photoId)}/like`,
            {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({action}),
            },
        );

        const payload = (await response.json().catch(() => null)) as {
            ok?: boolean;
            likesCount?: number | null;
        } | null;

        if (!response.ok || !payload?.ok) {
            throw new Error("Like request failed");
        }

        const latest = ensureClientInitialized();
        const settledPending = new Set(latest.pendingIds);
        settledPending.delete(photoId);

        const settledCounts = new Map(latest.liveCounts);
        if (typeof payload.likesCount === "number") {
            settledCounts.set(photoId, payload.likesCount);
        }

        updateSnapshot({
            liveCounts: settledCounts,
            pendingIds: settledPending,
        });
        return true;
    } catch {
        // Roll back optimistic state if persistence failed
        const latest = ensureClientInitialized();
        const revertedLikedIds = new Set(latest.likedIds);
        if (wasLiked) {
            revertedLikedIds.add(photoId);
        } else {
            revertedLikedIds.delete(photoId);
        }

        const revertedCounts = new Map(latest.liveCounts);
        revertedCounts.set(photoId, previousCount);

        const settledPending = new Set(latest.pendingIds);
        settledPending.delete(photoId);

        writeLikedIdsToStorage(revertedLikedIds);
        updateSnapshot({
            likedIds: revertedLikedIds,
            liveCounts: revertedCounts,
            pendingIds: settledPending,
        });
        return false;
    }
}

export function usePhotoLike(photoId: string, initialLikesCount: number) {
    const snapshot = useSyncExternalStore(
        subscribe,
        getClientSnapshot,
        getServerSnapshot,
    );

    const isLiked = snapshot.likedIds.has(photoId);
    const likesCount = snapshot.liveCounts.get(photoId) ?? initialLikesCount;
    const isPending = snapshot.pendingIds.has(photoId);

    const toggle = useCallback(() => {
        void togglePhotoLike(photoId, initialLikesCount);
    }, [photoId, initialLikesCount]);

    return {
        isLiked,
        likesCount,
        isPending,
        toggle,
    };
}

export function useLivePhotoCounts(): ReadonlyMap<string, number> {
    const snapshot = useSyncExternalStore(
        subscribe,
        getClientSnapshot,
        getServerSnapshot,
    );
    return snapshot.liveCounts;
}
