"use client";

import {useMemo} from "react";
import {CameraIcon} from "@phosphor-icons/react";
import {EmptyState} from "@/components/ui/empty-state";
import {PhotoMasonryGrid} from "@/components/portfolio/photo-masonry-grid";
import {PhotoSortDropdown} from "@/components/portfolio/photo-sort-dropdown";
import {sortPhotosByCaptureDate} from "@/lib/formatters";
import {useLivePhotoCounts} from "@/lib/photo-likes-store";
import {usePhotoSortOrder} from "@/lib/photography-sort-store";
import type {Photo} from "@/types/portfolio";

interface PhotoCollectionProps {
    title: string;
    photos: Photo[];
}

export function PhotoCollection({title, photos}: PhotoCollectionProps) {
    const [sortOrder, setSortOrder] = usePhotoSortOrder();
    const liveCounts = useLivePhotoCounts();

    const photosWithLiveCounts = useMemo(
        () =>
            liveCounts.size === 0
                ? photos
                : photos.map((photo) => {
                    const liveCount = liveCounts.get(photo.id);
                    return liveCount !== undefined
                        ? {...photo, likesCount: liveCount}
                        : photo;
                }),
        [photos, liveCounts],
    );

    const sortedPhotos = useMemo(
        () => sortPhotosByCaptureDate(photosWithLiveCounts, sortOrder),
        [photosWithLiveCounts, sortOrder],
    );

    return (
        <>
            <header className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div className="space-y-2">
                    <h1 className="font-photography text-4xl font-normal italic text-ink-primary sm:text-5xl">
                        {`#${title.replace(/^#/, "")}`}
                    </h1>
                    <p className="max-w-xl text-xs leading-relaxed text-ink-secondary sm:text-sm">
                        Moments, architecture, light, and places captured through the lens.
                        Click any photograph to view full frame and camera details.
                    </p>
                </div>

                {photos.length > 0 && (
                    <div className="flex shrink-0 items-center self-start sm:self-end">
                        <PhotoSortDropdown
                            value={sortOrder}
                            onChange={setSortOrder}
                            align="left"
                            menuClassName="sm:right-0 sm:left-auto"
                        />
                    </div>
                )}
            </header>

            {sortedPhotos.length === 0 ? (
                <EmptyState
                    icon={<CameraIcon size={20}/>}
                    title="No photographs published yet"
                    description="Visible photographs will appear here once uploaded."
                />
            ) : (
                <PhotoMasonryGrid photos={sortedPhotos}/>
            )}
        </>
    );
}
