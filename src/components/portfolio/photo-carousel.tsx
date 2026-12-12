"use client";

import {useMemo, useSyncExternalStore, type CSSProperties} from "react";
import Link from "next/link";
import {ShimmerImage} from "@/components/ui/shimmer-image";
import {cn} from "@/lib/cn";
import {
    formatYear,
    getPhotoFrameOrientation,
    type PhotoFrameOrientation,
} from "@/lib/formatters";
import type {Photo} from "@/types/portfolio";

// Target visual drift speed (~26 px/sec = calm, slow exhibition pace)
const PIXELS_PER_SECOND = 26;
// Estimated desktop card dimensions at lg:h-68 (272px) + gap-5 (20px)
const ESTIMATED_WIDTH_BY_ORIENTATION: Record<PhotoFrameOrientation, number> = {
    portrait: 204,
    square: 272,
    landscape: 363,
};
const FRAME_ASPECT_CLASS: Record<PhotoFrameOrientation, string> = {
    portrait: "aspect-[3/4]",
    square: "aspect-square",
    landscape: "aspect-[4/3]",
};
const CARD_SIZES_BY_ORIENTATION: Record<PhotoFrameOrientation, string> = {
    portrait: "(max-width: 640px) 156px, (max-width: 1024px) 180px, 204px",
    square: "(max-width: 640px) 208px, (max-width: 1024px) 240px, 272px",
    landscape: "(max-width: 640px) 278px, (max-width: 1024px) 320px, 363px",
};
const CARD_GAP_PX = 20;
// Keep each row's duplicated 2x track safely under 16,384px GPU texture limits
const MAX_HALF_TRACK_WIDTH_PX = 6800;
const MIN_HALF_TRACK_WIDTH_PX = 2400;
const MAX_UNIQUE_PHOTOS_PER_ROW = 20;

const PLACEHOLDER_ROWS: ReadonlyArray<ReadonlyArray<PhotoFrameOrientation>> = [
    ["landscape", "portrait", "square", "landscape", "portrait", "landscape", "square"],
    ["portrait", "landscape", "square", "portrait", "landscape", "portrait", "landscape"],
];

let cachedClientSeed: number | null = null;

function subscribeNoop(): () => void {
    return () => {};
}

function getServerSeed(): number | null {
    return null;
}

function getClientSeed(): number {
    if (cachedClientSeed === null) {
        if (
            typeof crypto !== "undefined" &&
            typeof crypto.getRandomValues === "function"
        ) {
            const buffer = new Uint32Array(1);
            crypto.getRandomValues(buffer);
            cachedClientSeed = buffer[0] || 1;
        } else {
            cachedClientSeed = Math.floor(Math.random() * 0xffffffff) || 1;
        }
    }
    return cachedClientSeed;
}

function createMulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function estimateCardWidthPx(photo: Photo): number {
    return (
        ESTIMATED_WIDTH_BY_ORIENTATION[getPhotoFrameOrientation(photo)] +
        CARD_GAP_PX
    );
}

function shufflePhotos(photos: Photo[], seed: number): Photo[] {
    const result = [...photos];
    const random = createMulberry32(seed);
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

interface CarouselItem {
    key: string;
    photo: Photo;
    isRepeat: boolean;
}

interface CarouselRowTrack {
    items: CarouselItem[];
    durationSeconds: number;
    reverse: boolean;
}

function buildRowTrack(
    rowPhotos: Photo[],
    reverse: boolean,
): CarouselRowTrack | null {
    if (rowPhotos.length === 0) return null;

    const selected: Photo[] = [];
    let selectedWidth = 0;
    for (const photo of rowPhotos) {
        const cardWidth = estimateCardWidthPx(photo);
        if (
            selected.length >= MAX_UNIQUE_PHOTOS_PER_ROW ||
            (selected.length >= 6 &&
                selectedWidth + cardWidth > MAX_HALF_TRACK_WIDTH_PX)
        ) {
            break;
        }
        selected.push(photo);
        selectedWidth += cardWidth;
    }

    if (selected.length === 0) return null;

    // Ensure a single track half exceeds wide desktop viewports for a seamless loop
    const items: CarouselItem[] = [];
    let trackHalfWidth = 0;
    let pass = 0;
    while (trackHalfWidth < MIN_HALF_TRACK_WIDTH_PX || pass === 0) {
        for (const photo of selected) {
            items.push({
                key: `${pass}-${photo.id}`,
                photo,
                isRepeat: pass > 0,
            });
            trackHalfWidth += estimateCardWidthPx(photo);
        }
        pass += 1;
        if (pass >= 12) break;
    }

    const durationSeconds = Math.max(
        30,
        Math.round(trackHalfWidth / PIXELS_PER_SECOND),
    );

    return {items, durationSeconds, reverse};
}

function buildCarouselRows(
    photos: Photo[],
    seed: number,
): CarouselRowTrack[] {
    const shuffled = shufflePhotos(photos, seed);

    if (shuffled.length === 1) {
        const singleRow = buildRowTrack(shuffled, false);
        return singleRow ? [singleRow] : [];
    }

    const topRowPhotos: Photo[] = [];
    const bottomRowPhotos: Photo[] = [];
    shuffled.forEach((photo, index) => {
        if (index % 2 === 0) {
            topRowPhotos.push(photo);
        } else {
            bottomRowPhotos.push(photo);
        }
    });

    const rows: CarouselRowTrack[] = [];
    const topTrack = buildRowTrack(topRowPhotos, false);
    const bottomTrack = buildRowTrack(bottomRowPhotos, true);
    if (topTrack) rows.push(topTrack);
    if (bottomTrack) rows.push(bottomTrack);
    return rows;
}

function CarouselCard({
                          photo,
                          isDuplicate,
                      }: {
    photo: Photo;
    isDuplicate: boolean;
}) {
    const orientation = getPhotoFrameOrientation(photo);
    const metaLine = [
        photo.location,
        photo.captureDate ? formatYear(photo.captureDate) : null,
    ]
        .filter(Boolean)
        .join(" · ");

    return (
        <Link
            href={`/photography/${photo.id}`}
            tabIndex={isDuplicate ? -1 : undefined}
            aria-label={isDuplicate ? undefined : `View photograph: ${photo.title}`}
            className={cn(
                "photo-carousel-frame group relative block h-52 shrink-0 overflow-hidden rounded-[var(--radius-xl)] bg-surface-photo-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-surface-photo-band sm:h-60 lg:h-68",
                FRAME_ASPECT_CLASS[orientation],
            )}
        >
            <ShimmerImage
                src={photo.thumbnailUrl ?? photo.imageUrl}
                alt={isDuplicate ? "" : photo.title}
                fill
                quality={85}
                sizes={CARD_SIZES_BY_ORIENTATION[orientation]}
                shimmerTone="dark"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />

            <span
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 pt-7 pb-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                <span className="block truncate font-photography text-base leading-snug text-white">
                    {photo.title}
                </span>
                {metaLine && (
                    <span className="mt-0.5 block truncate text-[11px] text-white/75">
                        {metaLine}
                    </span>
                )}
            </span>
        </Link>
    );
}

interface PhotoCarouselProps {
    photos: Photo[];
}

export function PhotoCarousel({photos}: PhotoCarouselProps) {
    const seed = useSyncExternalStore(
        subscribeNoop,
        getClientSeed,
        getServerSeed,
    );

    const rows = useMemo(() => {
        if (seed === null || photos.length === 0) {
            return null;
        }
        return buildCarouselRows(photos, seed);
    }, [photos, seed]);

    if (photos.length === 0) {
        return null;
    }

    // Brief pre-hydration placeholder matching exact 2-row height (CLS = 0, no image swap flash)
    if (!rows || rows.length === 0) {
        const placeholderRowCount = photos.length === 1 ? 1 : 2;
        return (
            <div className="space-y-5 overflow-hidden py-1" aria-hidden="true">
                {PLACEHOLDER_ROWS.slice(0, placeholderRowCount).map(
                    (rowOrientations, rowIndex) => (
                        <div key={rowIndex} className="flex items-center gap-5 px-5">
                            {rowOrientations.map((orientation, index) => (
                                <div
                                    key={index}
                                    className={cn(
                                        "shimmer shimmer-dark photo-carousel-frame h-52 shrink-0 rounded-[var(--radius-xl)] sm:h-60 lg:h-68",
                                        FRAME_ASPECT_CLASS[orientation],
                                    )}
                                />
                            ))}
                        </div>
                    ),
                )}
            </div>
        );
    }

    return (
        <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Photography gallery showcase"
            className="photo-carousel-viewport relative overflow-hidden py-1"
        >
            {/* Left & right soft edge fades into the dark exhibition band */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-surface-photo-band to-transparent sm:w-16 lg:w-24 motion-reduce:hidden"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-surface-photo-band to-transparent sm:w-16 lg:w-24 motion-reduce:hidden"
            />

            <div className="space-y-5">
                {rows.map((row, rowIndex) => {
                    const trackStyle = {
                        "--carousel-duration": `${row.durationSeconds}s`,
                    } as CSSProperties;

                    return (
                        <div
                            key={rowIndex}
                            className="overflow-hidden motion-reduce:overflow-x-auto"
                        >
                            <div
                                className={cn(
                                    "photo-carousel-track",
                                    row.reverse && "photo-carousel-track-reverse",
                                )}
                                style={trackStyle}
                            >
                                {/* Primary accessible track */}
                                <div className="flex shrink-0 items-center gap-5 pr-5">
                                    {row.items.map((item) => (
                                        <CarouselCard
                                            key={item.key}
                                            photo={item.photo}
                                            isDuplicate={item.isRepeat}
                                        />
                                    ))}
                                </div>

                                {/* Seamless loop mirror track (hidden from assistive tech & reduced-motion) */}
                                <div
                                    aria-hidden="true"
                                    className="flex shrink-0 items-center gap-5 pr-5 motion-reduce:hidden"
                                >
                                    {row.items.map((item) => (
                                        <CarouselCard
                                            key={`dup-${item.key}`}
                                            photo={item.photo}
                                            isDuplicate={true}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
