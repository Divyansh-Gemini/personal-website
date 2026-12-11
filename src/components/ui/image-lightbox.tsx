"use client";

import {useCallback, useEffect, useRef} from "react";
import {CaretLeftIcon, CaretRightIcon, XIcon} from "@phosphor-icons/react";
import {ShimmerImage} from "@/components/ui/shimmer-image";
import {cn} from "@/lib/cn";

export interface LightboxImageItem {
    id: string;
    src: string;
    alt: string;
    caption?: string | null;
}

interface ImageLightboxProps {
    items: LightboxImageItem[];
    activeIndex: number | null;
    onClose: () => void;
    onIndexChange: (index: number) => void;
    dialogLabel?: string;
}

export function ImageLightbox({
                                  items,
                                  activeIndex,
                                  onClose,
                                  onIndexChange,
                                  dialogLabel = "Image preview",
                              }: ImageLightboxProps) {
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const isOpen = activeIndex !== null && items[activeIndex] !== undefined;
    const hasMultiple = items.length > 1;

    const showPrevious = useCallback(() => {
        if (activeIndex === null || !hasMultiple) return;
        onIndexChange((activeIndex - 1 + items.length) % items.length);
    }, [activeIndex, hasMultiple, items.length, onIndexChange]);

    const showNext = useCallback(() => {
        if (activeIndex === null || !hasMultiple) return;
        onIndexChange((activeIndex + 1) % items.length);
    }, [activeIndex, hasMultiple, items.length, onIndexChange]);

    useEffect(() => {
        if (!isOpen) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        closeButtonRef.current?.focus();

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                event.preventDefault();
                onClose();
            } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                showPrevious();
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                showNext();
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
            previouslyFocused?.focus();
        };
    }, [isOpen, onClose, showNext, showPrevious]);

    if (!isOpen || activeIndex === null) {
        return null;
    }

    const currentItem = items[activeIndex];

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={dialogLabel}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--surface-overlay)] p-4 backdrop-blur-[2px] sm:p-8"
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            {/* Top toolbar */}
            <div className="mb-4 flex w-full max-w-5xl items-center justify-between text-ink-on-photo-band">
        <span className="text-xs font-medium text-ink-on-photo-band-muted">
          {hasMultiple ? `${activeIndex + 1} / ${items.length}` : ""}
        </span>

                <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={onClose}
                    aria-label="Close image preview"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-white/15 bg-black/50 text-ink-on-photo-band transition-colors hover:border-white/35 hover:bg-black/80 cursor-pointer"
                >
                    <XIcon size={20} weight="bold" aria-hidden="true"/>
                </button>
            </div>

            {/* Main image stage */}
            <div className="relative flex w-full max-w-5xl flex-1 items-center justify-center">
                {hasMultiple && (
                    <button
                        type="button"
                        onClick={showPrevious}
                        aria-label="Previous image"
                        className="absolute left-0 z-10 inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-white/15 bg-black/60 text-ink-on-photo-band transition-colors hover:border-white/35 hover:bg-black/85 sm:left-2 cursor-pointer"
                    >
                        <CaretLeftIcon size={20} weight="bold" aria-hidden="true"/>
                    </button>
                )}

                <figure className="flex w-full flex-col items-center justify-center px-12 sm:px-16">
                    <div
                        className="relative h-[56vh] w-full overflow-hidden rounded-[var(--radius-xl)] border border-white/15 bg-surface-photo-card shadow-[var(--shadow-modal)] sm:h-[68vh]">
                        <ShimmerImage
                            key={currentItem.id}
                            src={currentItem.src}
                            alt={currentItem.alt}
                            fill
                            sizes="(max-width: 1024px) 88vw, 960px"
                            shimmerTone="dark"
                            className="object-contain p-2 sm:p-4"
                            priority
                        />
                    </div>

                    <figcaption className="mt-3 min-h-[1.25rem] max-w-2xl text-center text-xs text-ink-on-photo-band-muted">
                        {currentItem.caption ?? ""}
                    </figcaption>
                </figure>

                {hasMultiple && (
                    <button
                        type="button"
                        onClick={showNext}
                        aria-label="Next image"
                        className="absolute right-0 z-10 inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-white/15 bg-black/60 text-ink-on-photo-band transition-colors hover:border-white/35 hover:bg-black/85 sm:right-2 cursor-pointer"
                    >
                        <CaretRightIcon size={20} weight="bold" aria-hidden="true"/>
                    </button>
                )}
            </div>

            {/* Thumbnail strip */}
            {hasMultiple && (
                <div className="mt-4 flex max-w-full items-center gap-2 overflow-x-auto pb-1">
                    {items.map((item, idx) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onIndexChange(idx)}
                            aria-label={`View image ${idx + 1}: ${item.alt}`}
                            aria-current={idx === activeIndex ? "true" : undefined}
                            className={cn(
                                "relative h-12 w-16 shrink-0 overflow-hidden rounded-[var(--radius-md)] border transition-all cursor-pointer",
                                idx === activeIndex
                                    ? "border-white opacity-100 ring-1 ring-white"
                                    : "border-white/20 opacity-55 hover:opacity-90",
                            )}
                        >
                            <ShimmerImage
                                src={item.src}
                                alt=""
                                fill
                                sizes="64px"
                                shimmerTone="dark"
                                className="object-cover"
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
