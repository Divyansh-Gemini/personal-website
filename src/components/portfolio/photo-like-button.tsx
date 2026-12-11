"use client";

import {HeartIcon} from "@phosphor-icons/react";
import {cn} from "@/lib/cn";
import {usePhotoLike} from "@/lib/photo-likes-store";

export interface PhotoLikeButtonProps {
    photoId: string;
    photoTitle: string;
    initialLikesCount: number;
    variant?: "compact" | "detail";
    className?: string;
}

export function PhotoLikeButton({
                                    photoId,
                                    photoTitle,
                                    initialLikesCount,
                                    variant = "compact",
                                    className,
                                }: PhotoLikeButtonProps) {
    const {isLiked, likesCount, isPending, toggle} = usePhotoLike(
        photoId,
        initialLikesCount,
    );

    const accessibleLabel = isLiked
        ? `Unlike ${photoTitle} (${likesCount} ${likesCount === 1 ? "like" : "likes"})`
        : `Like ${photoTitle} (${likesCount} ${likesCount === 1 ? "like" : "likes"})`;

    if (variant === "detail") {
        const countLabel =
            likesCount === 0
                ? "Like"
                : `${likesCount} ${likesCount === 1 ? "like" : "likes"}`;

        return (
            <button
                type="button"
                onClick={toggle}
                disabled={isPending}
                aria-pressed={isLiked}
                aria-label={accessibleLabel}
                className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border px-3 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--focus-ring-offset)] disabled:cursor-wait",
                    isLiked
                        ? "border-status-error-border bg-status-error-bg text-status-error-ink"
                        : "border-border-default bg-surface-page text-ink-secondary hover:border-border-strong hover:bg-surface-subtle hover:text-ink-primary",
                    className,
                )}
            >
                <HeartIcon
                    size={14}
                    weight={isLiked ? "fill" : "regular"}
                    aria-hidden="true"
                    className={cn(
                        "shrink-0 transition-transform duration-150",
                        isLiked && "text-status-error-solid",
                    )}
                />
                <span>{countLabel}</span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={toggle}
            disabled={isPending}
            aria-pressed={isLiked}
            aria-label={accessibleLabel}
            className={cn(
                "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[var(--radius-md)] px-2 text-xs font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:cursor-wait",
                isLiked
                    ? "bg-status-error-bg text-status-error-ink"
                    : "text-ink-muted hover:bg-surface-subtle hover:text-ink-primary",
                className,
            )}
        >
            <HeartIcon
                size={14}
                weight={isLiked ? "fill" : "regular"}
                aria-hidden="true"
                className={cn(
                    "shrink-0 transition-transform duration-150",
                    isLiked && "text-status-error-solid",
                )}
            />
            <span>{likesCount}</span>
        </button>
    );
}
