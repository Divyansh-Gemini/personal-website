import Link from "next/link";
import {ShimmerImage} from "@/components/ui/shimmer-image";
import {cn} from "@/lib/cn";
import {formatYear} from "@/lib/formatters";
import type {Photo} from "@/types/portfolio";

interface PhotoGridProps {
    photos: Photo[];
    variant: "featured" | "collection";
}

/**
 * Curated desktop column spans for the homepage featured mosaic (12-column grid),
 * echoing the varied landscape/portrait rhythm of the Figma design reference.
 * Gracefully wraps for any number of featured photographs.
 */
const FEATURED_DESKTOP_SPANS = [
    "lg:col-span-4",
    "lg:col-span-2",
    "lg:col-span-2",
    "lg:col-span-4",
    "lg:col-span-2",
    "lg:col-span-2",
    "lg:col-span-4",
    "lg:col-span-2",
    "lg:col-span-2",
] as const;

export function PhotoGrid({photos, variant}: PhotoGridProps) {
    if (variant === "featured") {
        return (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-12">
                {photos.map((photo, index) => {
                    const spanClass =
                        FEATURED_DESKTOP_SPANS[index % FEATURED_DESKTOP_SPANS.length];

                    return (
                        <Link
                            key={photo.id}
                            href={`/photography/${photo.id}`}
                            aria-label={`View photograph: ${photo.title}`}
                            className={cn(
                                "photo-frame-border group relative block h-44 overflow-hidden rounded-[var(--radius-xl)] bg-surface-photo-card sm:h-52 lg:h-56",
                                spanClass,
                            )}
                        >
                            <ShimmerImage
                                src={photo.thumbnailUrl ?? photo.imageUrl}
                                alt={photo.title}
                                fill
                                quality={85}
                                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 320px"
                                shimmerTone="dark"
                                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                            <span
                                className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent px-3 pt-6 pb-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                <span className="block truncate font-photography text-base text-white">
                  {photo.title}
                </span>
              </span>
                        </Link>
                    );
                })}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo) => (
                <Link
                    key={photo.id}
                    href={`/photography/${photo.id}`}
                    className="group flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border-default bg-surface-page transition-all duration-200 hover:border-border-strong hover:shadow-[var(--shadow-sm)]"
                >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-photo-card">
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

                    <div className="flex flex-1 flex-col justify-between gap-1 p-4">
                        <h2 className="font-photography text-xl text-ink-primary">
                            {photo.title}
                        </h2>

                        {(photo.location || photo.captureDate) && (
                            <p className="truncate text-xs text-ink-muted">
                                {[
                                    photo.location,
                                    photo.captureDate
                                        ? formatYear(photo.captureDate)
                                        : null,
                                ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </p>
                        )}
                    </div>
                </Link>
            ))}
        </div>
    );
}
