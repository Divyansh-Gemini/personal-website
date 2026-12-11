"use client";

import {useCallback, useEffect, useMemo, useState} from "react";
import Link from "next/link";
import {
    ApertureIcon,
    ArrowLeftIcon,
    CalendarBlankIcon,
    CameraIcon,
    CaretLeftIcon,
    CaretRightIcon,
    EyeIcon,
    GaugeIcon,
    MapPinIcon,
    SlidersHorizontalIcon,
    TimerIcon,
} from "@phosphor-icons/react";
import type {Icon} from "@phosphor-icons/react";
import {Container} from "@/components/ui/container";
import {ShimmerImage} from "@/components/ui/shimmer-image";
import {PhotoLikeButton} from "@/components/portfolio/photo-like-button";
import {
    formatCaptureDate,
    sortPhotosByCaptureDate,
} from "@/lib/formatters";
import {useLivePhotoCounts} from "@/lib/photo-likes-store";
import {usePhotoSortOrder} from "@/lib/photography-sort-store";
import type {Photo} from "@/types/portfolio";

interface PhotoDetailViewProps {
    initialPhoto: Photo;
    photos: Photo[];
    siteName: string;
}

interface MetadataEntry {
    label: string;
    value: string;
    icon: Icon;
}

export function PhotoDetailView({
                                    initialPhoto,
                                    photos,
                                    siteName,
                                }: PhotoDetailViewProps) {
    const [sortOrder] = usePhotoSortOrder();
    const liveCounts = useLivePhotoCounts();
    const [activePhotoId, setActivePhotoId] = useState(initialPhoto.id);

    const photosWithLiveCounts = useMemo(
        () =>
            liveCounts.size === 0
                ? photos
                : photos.map((item) => {
                    const liveCount = liveCounts.get(item.id);
                    return liveCount !== undefined
                        ? {...item, likesCount: liveCount}
                        : item;
                }),
        [photos, liveCounts],
    );

    const orderedPhotos = useMemo(
        () => sortPhotosByCaptureDate(photosWithLiveCounts, sortOrder),
        [photosWithLiveCounts, sortOrder],
    );

    const photosById = useMemo(
        () => new Map(orderedPhotos.map((item) => [item.id, item])),
        [orderedPhotos],
    );

    const currentIndex = useMemo(
        () => orderedPhotos.findIndex((item) => item.id === activePhotoId),
        [orderedPhotos, activePhotoId],
    );

    const photo =
        (currentIndex >= 0 ? orderedPhotos[currentIndex] : null) ??
        photosById.get(activePhotoId) ??
        initialPhoto;

    const prevPhoto = currentIndex > 0 ? orderedPhotos[currentIndex - 1] : null;
    const nextPhoto =
        currentIndex >= 0 && currentIndex < orderedPhotos.length - 1
            ? orderedPhotos[currentIndex + 1]
            : null;
    const position =
        currentIndex >= 0
            ? {current: currentIndex + 1, total: orderedPhotos.length}
            : null;

    const navigateToPhoto = useCallback(
        (target: Photo) => {
            setActivePhotoId(target.id);
            if (typeof window !== "undefined") {
                const nextUrl = `/photography/${target.id}`;
                if (window.location.pathname !== nextUrl) {
                    window.history.pushState(null, "", nextUrl);
                }
                document.title = `${target.title} | ${siteName}`;
            }
        },
        [siteName],
    );

    // Sync active photo when using browser Back / Forward between photos
    useEffect(() => {
        function handlePopState() {
            const match = /^\/photography\/([^/?#]+)$/.exec(
                window.location.pathname,
            );
            if (!match) return;
            const targetId = decodeURIComponent(match[1]);
            const target = photosById.get(targetId);
            if (target) {
                setActivePhotoId(target.id);
                document.title = `${target.title} | ${siteName}`;
            }
        }

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, [photosById, siteName]);

    // Keyboard ArrowLeft / ArrowRight navigation
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
                return;
            }
            const target = event.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.tagName === "SELECT" ||
                    target.isContentEditable)
            ) {
                return;
            }

            if (event.key === "ArrowLeft" && prevPhoto) {
                event.preventDefault();
                navigateToPhoto(prevPhoto);
            } else if (event.key === "ArrowRight" && nextPhoto) {
                event.preventDefault();
                navigateToPhoto(nextPhoto);
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [prevPhoto, nextPhoto, navigateToPhoto]);

    const rawMetadata: Array<MetadataEntry | null> = [
        photo.location
            ? {label: "Location", value: photo.location, icon: MapPinIcon}
            : null,
        photo.captureDate
            ? {
                label: "Captured",
                value: formatCaptureDate(photo.captureDate),
                icon: CalendarBlankIcon,
            }
            : null,
        photo.camera
            ? {label: "Camera", value: photo.camera, icon: CameraIcon}
            : null,
        photo.lens
            ? {label: "Lens", value: photo.lens, icon: EyeIcon}
            : null,
        photo.focalLength
            ? {
                label: "Focal length",
                value: photo.focalLength,
                icon: SlidersHorizontalIcon,
            }
            : null,
        photo.aperture
            ? {label: "Aperture", value: photo.aperture, icon: ApertureIcon}
            : null,
        photo.shutterSpeed
            ? {label: "Shutter speed", value: photo.shutterSpeed, icon: TimerIcon}
            : null,
        photo.iso
            ? {label: "ISO", value: photo.iso, icon: GaugeIcon}
            : null,
    ];

    const metadataEntries = rawMetadata.filter(
        (entry): entry is MetadataEntry => entry !== null,
    );

    const showNav = Boolean(prevPhoto || nextPhoto);

    return (
        <article className="py-5 sm:py-6">
            <Container size="wide">
                {/* Top navigation bar: Back + Prev / Next */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                    <Link
                        href="/photography"
                        className="group inline-flex items-center gap-2 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
                    >
                        <ArrowLeftIcon
                            size={14}
                            weight="bold"
                            aria-hidden="true"
                            className="transition-transform duration-150 group-hover:-translate-x-0.5"
                        />
                        <span>Back to photography</span>
                    </Link>

                    {showNav && (
                        <nav
                            aria-label="Photograph navigation"
                            className="flex items-center gap-2"
                        >
                            <button
                                type="button"
                                disabled={!prevPhoto}
                                onClick={() => prevPhoto && navigateToPhoto(prevPhoto)}
                                aria-label={
                                    prevPhoto
                                        ? `Previous photograph: ${prevPhoto.title}`
                                        : "No previous photograph"
                                }
                                title={prevPhoto?.title}
                                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-border-default bg-surface-page px-3 text-xs font-medium text-ink-primary transition-colors hover:border-border-strong hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-border-subtle disabled:text-ink-muted disabled:opacity-45 disabled:hover:bg-surface-page cursor-pointer"
                            >
                                <CaretLeftIcon size={13} weight="bold" aria-hidden="true"/>
                                <span>Prev</span>
                            </button>

                            {position && (
                                <span className="px-1.5 text-xs tabular-nums text-ink-muted">
                                    {position.current} / {position.total}
                                </span>
                            )}

                            <button
                                type="button"
                                disabled={!nextPhoto}
                                onClick={() => nextPhoto && navigateToPhoto(nextPhoto)}
                                aria-label={
                                    nextPhoto
                                        ? `Next photograph: ${nextPhoto.title}`
                                        : "No next photograph"
                                }
                                title={nextPhoto?.title}
                                className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-border-default bg-surface-page px-3 text-xs font-medium text-ink-primary transition-colors hover:border-border-strong hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:cursor-not-allowed disabled:border-border-subtle disabled:text-ink-muted disabled:opacity-45 disabled:hover:bg-surface-page cursor-pointer"
                            >
                                <span>Next</span>
                                <CaretRightIcon size={13} weight="bold" aria-hidden="true"/>
                            </button>
                        </nav>
                    )}
                </div>

                {/* Main exhibition layout: Large photograph on left, Title + Description + single-column EXIF on right */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
                    {/* Large photograph frame — only the image shimmers while loading */}
                    <div
                        className="relative h-[52vh] w-full overflow-hidden rounded-[var(--radius-2xl)] border border-border-default bg-surface-photo-band shadow-[var(--shadow-md)] sm:h-[62vh] lg:h-[calc(100dvh-10.5rem)] lg:min-h-[30rem] lg:max-h-[46rem]">
                        <ShimmerImage
                            key={photo.id}
                            src={photo.imageUrl}
                            alt={photo.title}
                            fill
                            priority
                            quality={95}
                            sizes="(max-width: 1024px) 94vw, 72vw"
                            shimmerTone="dark"
                            className="object-contain p-3 sm:p-5"
                        />

                        {prevPhoto && (
                            <button
                                type="button"
                                onClick={() => navigateToPhoto(prevPhoto)}
                                aria-label={`Previous photograph: ${prevPhoto.title}`}
                                title={`Previous: ${prevPhoto.title}`}
                                className="absolute top-1/2 left-3 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/85 backdrop-blur-xs transition-colors hover:border-white/30 hover:bg-black/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-4 sm:h-10 sm:w-10 cursor-pointer"
                            >
                                <CaretLeftIcon size={18} weight="bold" aria-hidden="true"/>
                            </button>
                        )}

                        {nextPhoto && (
                            <button
                                type="button"
                                onClick={() => navigateToPhoto(nextPhoto)}
                                aria-label={`Next photograph: ${nextPhoto.title}`}
                                title={`Next: ${nextPhoto.title}`}
                                className="absolute top-1/2 right-3 z-10 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/45 text-white/85 backdrop-blur-xs transition-colors hover:border-white/30 hover:bg-black/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-4 sm:h-10 sm:w-10 cursor-pointer"
                            >
                                <CaretRightIcon size={18} weight="bold" aria-hidden="true"/>
                            </button>
                        )}
                    </div>

                    {/* Right sidebar: Title, Description & single-column Details & EXIF */}
                    <aside
                        aria-label="Photograph details and metadata"
                        className="rounded-[var(--radius-xl)] border border-border-subtle bg-surface-elevated p-5 lg:sticky lg:top-[calc(var(--header-height)+1.25rem)]"
                    >
                        <div>
                            <h1 className="font-photography text-2xl font-normal italic leading-snug text-ink-primary sm:text-3xl">
                                {photo.title}
                            </h1>

                            {photo.description && (
                                <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary sm:text-[13px]">
                                    {photo.description}
                                </p>
                            )}

                            <div className="mt-3.5">
                                <PhotoLikeButton
                                    photoId={photo.id}
                                    photoTitle={photo.title}
                                    initialLikesCount={photo.likesCount}
                                    variant="detail"
                                />
                            </div>
                        </div>

                        {metadataEntries.length > 0 && (
                            <div className="mt-5 border-t border-border-subtle pt-4">
                                <h2 className="mb-2.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                                    Details &amp; EXIF
                                </h2>

                                <dl className="divide-y divide-border-subtle/70">
                                    {metadataEntries.map((entry) => {
                                        const Icon = entry.icon;
                                        return (
                                            <div
                                                key={entry.label}
                                                className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                                            >
                                                <dt className="inline-flex shrink-0 items-center gap-1.5 text-[11px] text-ink-muted">
                                                    <Icon
                                                        size={13}
                                                        weight="regular"
                                                        aria-hidden={true}
                                                        className="shrink-0"
                                                    />
                                                    <span>{entry.label}</span>
                                                </dt>
                                                <dd className="min-w-0 break-words text-right text-xs leading-snug font-medium text-ink-primary">
                                                    {entry.value}
                                                </dd>
                                            </div>
                                        );
                                    })}
                                </dl>
                            </div>
                        )}
                    </aside>
                </div>
            </Container>
        </article>
    );
}
