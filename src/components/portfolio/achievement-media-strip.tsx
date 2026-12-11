"use client";

import {useState} from "react";
import {
    ImageLightbox,
    type LightboxImageItem,
} from "@/components/ui/image-lightbox";
import {ShimmerImage} from "@/components/ui/shimmer-image";
import type {AchievementMedia} from "@/types/portfolio";

interface AchievementMediaStripProps {
    achievementTitle: string;
    media: AchievementMedia[];
}

export function AchievementMediaStrip({achievementTitle, media}: AchievementMediaStripProps) {
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    if (media.length === 0) {
        return null;
    }

    const lightboxItems: LightboxImageItem[] = media.map((item) => ({
        id: item.id,
        src: item.imageUrl,
        alt: item.altText,
        caption: item.caption,
    }));

    return (
        <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                {media.map((item, index) => (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        aria-label={`View larger image: ${item.altText}`}
                        className="group relative h-12 w-16 overflow-hidden rounded-[var(--radius-md)] border border-border-default bg-surface-subtle transition-all duration-150 hover:border-border-strong hover:shadow-[var(--shadow-xs)] sm:h-14 sm:w-20 cursor-pointer"
                    >
                        <ShimmerImage
                            src={item.imageUrl}
                            alt={item.altText}
                            fill
                            sizes="80px"
                            className="object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                    </button>
                ))}
            </div>

            <ImageLightbox
                items={lightboxItems}
                activeIndex={activeIndex}
                onClose={() => setActiveIndex(null)}
                onIndexChange={setActiveIndex}
                dialogLabel={`${achievementTitle} gallery`}
            />
        </>
    );
}
