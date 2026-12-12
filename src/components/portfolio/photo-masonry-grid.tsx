"use client";

import {useMemo, useSyncExternalStore} from "react";
import Link from "next/link";
import {ShimmerImage} from "@/components/ui/shimmer-image";
import {PhotoLikeButton} from "@/components/portfolio/photo-like-button";
import {cn} from "@/lib/cn";
import {
    formatYear,
    getPhotoFrameOrientation,
    type PhotoFrameOrientation,
} from "@/lib/formatters";
import type {Photo} from "@/types/portfolio";

// Relative visual height units per card (image aspect height + caption footer)
const CARD_HEIGHT_BY_ORIENTATION: Record<PhotoFrameOrientation, number> = {
    portrait: 4 / 3 + 0.28,
    square: 1 + 0.28,
    landscape: 3 / 4 + 0.28,
};

const FRAME_ASPECT_CLASS: Record<PhotoFrameOrientation, string> = {
    portrait: "aspect-[3/4]",
    square: "aspect-square",
    landscape: "aspect-[4/3]",
};

const COLUMN_GRID_CLASSES: Record<number, string> = {
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-4",
};

/**
 * Distributes photographs left-to-right into the shortest available column
 * so mixed 4:3 landscape, 1:1 square, and 3:4 portrait frames flow cleanly
 * with balanced column heights while preserving reading order across rows.
 */
function distributePhotosIntoColumns(
    photos: Photo[],
    columnCount: number,
): Photo[][] {
    const columns: Photo[][] = Array.from({length: columnCount}, () => []);
    const heights = new Array<number>(columnCount).fill(0);

    for (const photo of photos) {
        let shortestIndex = 0;
        for (let i = 1; i < columnCount; i++) {
            if (heights[i] < heights[shortestIndex]) {
                shortestIndex = i;
            }
        }
        columns[shortestIndex].push(photo);
        heights[shortestIndex] +=
            CARD_HEIGHT_BY_ORIENTATION[getPhotoFrameOrientation(photo)];
    }

    return columns;
}

function getViewportColumnCount(): number {
    if (typeof window === "undefined") return 0;
    if (window.matchMedia("(min-width: 1024px)").matches) return 4;
    if (window.matchMedia("(min-width: 768px)").matches) return 3;
    if (window.matchMedia("(min-width: 640px)").matches) return 2;
    return 1;
}

function subscribeToBreakpoints(callback: () => void): () => void {
    if (typeof window === "undefined") return () => {};
    const queries = [
        window.matchMedia("(min-width: 640px)"),
        window.matchMedia("(min-width: 768px)"),
        window.matchMedia("(min-width: 1024px)"),
    ];
    for (const mq of queries) {
        mq.addEventListener("change", callback);
    }
    return () => {
        for (const mq of queries) {
            mq.removeEventListener("change", callback);
        }
    };
}

function getServerColumnCount(): number {
    return 0;
}

function PhotoCollectionCard({photo}: { photo: Photo }) {
    const orientation = getPhotoFrameOrientation(photo);
    const metaLine = [
        photo.location,
        photo.captureDate ? formatYear(photo.captureDate) : null,
    ]
        .filter(Boolean)
        .join(" · ");

    return (
        <article className="group flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border-default bg-surface-page transition-all duration-200 hover:border-border-strong hover:shadow-[var(--shadow-sm)]">
            <Link
                href={`/photography/${photo.id}`}
                aria-label={`View photograph: ${photo.title}`}
                className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--focus-ring)]"
            >
                <div
                    className={cn(
                        "relative w-full overflow-hidden bg-surface-photo-card",
                        FRAME_ASPECT_CLASS[orientation],
                    )}
                >
                    <ShimmerImage
                        src={photo.thumbnailUrl ?? photo.imageUrl}
                        alt={photo.title}
                        fill
                        quality={85}
                        sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        shimmerTone="dark"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                </div>
            </Link>

            <div className="flex items-start justify-between gap-2 p-4">
                <Link
                    href={`/photography/${photo.id}`}
                    className="min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-[var(--radius-sm)]"
                >
                    <h2 className="font-photography text-xl leading-snug text-ink-primary">
                        {photo.title}
                    </h2>

                    {metaLine && (
                        <p className="mt-0.5 truncate text-xs text-ink-muted">{metaLine}</p>
                    )}
                </Link>

                <PhotoLikeButton
                    photoId={photo.id}
                    photoTitle={photo.title}
                    initialLikesCount={photo.likesCount}
                    variant="compact"
                    className="-mr-1.5"
                />
            </div>
        </article>
    );
}

interface PhotoMasonryGridProps {
    photos: Photo[];
}

export function PhotoMasonryGrid({photos}: PhotoMasonryGridProps) {
    const columnCount = useSyncExternalStore(
        subscribeToBreakpoints,
        getViewportColumnCount,
        getServerColumnCount,
    );

    const balancedColumns = useMemo(
        () =>
            columnCount >= 2
                ? distributePhotosIntoColumns(photos, columnCount)
                : null,
        [photos, columnCount],
    );

    // SSR fallback: responsive CSS grid preserving exact chronological order & orientation ratios.
    if (columnCount === 0) {
        return (
            <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {photos.map((photo) => (
                    <PhotoCollectionCard key={photo.id} photo={photo}/>
                ))}
            </div>
        );
    }

    if (columnCount === 1 || !balancedColumns) {
        return (
            <div className="flex flex-col gap-5">
                {photos.map((photo) => (
                    <PhotoCollectionCard key={photo.id} photo={photo}/>
                ))}
            </div>
        );
    }

    return (
        <div
            className={cn(
                "grid items-start gap-5",
                COLUMN_GRID_CLASSES[columnCount] ?? "grid-cols-4",
            )}
        >
            {balancedColumns.map((columnPhotos, columnIndex) => (
                <div key={columnIndex} className="flex flex-col gap-5">
                    {columnPhotos.map((photo) => (
                        <PhotoCollectionCard key={photo.id} photo={photo}/>
                    ))}
                </div>
            ))}
        </div>
    );
}
