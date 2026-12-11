"use client";

import {useCallback, useState, type ImgHTMLAttributes} from "react";
import Image, {type ImageProps} from "next/image";
import {cn} from "@/lib/cn";

export type ShimmerTone = "default" | "dark";

export interface ShimmerImageProps extends ImageProps {
    shimmerTone?: ShimmerTone;
    shimmerClassName?: string;
}

function getSourceKey(src: ImageProps["src"]): string {
    if (typeof src === "string") return src;
    if ("src" in src && typeof src.src === "string") return src.src;
    if ("default" in src && typeof src.default?.src === "string") {
        return src.default.src;
    }
    return "static-image";
}

/**
 * Next.js `<Image>` wrapper that renders a centralized shimmer overlay inside
 * its positioned (`relative overflow-hidden`) container while the image loads.
 */
export function ShimmerImage({
                                 src,
                                 alt,
                                 className,
                                 shimmerTone = "default",
                                 shimmerClassName,
                                 onLoad,
                                 onError,
                                 ...props
                             }: ShimmerImageProps) {
    const srcKey = getSourceKey(src);
    const [settledSrc, setSettledSrc] = useState<string | null>(null);
    const isLoaded = settledSrc === srcKey;

    const handleImgRef = useCallback(
        (node: HTMLImageElement | null) => {
            if (node && node.complete && node.naturalWidth > 0) {
                setSettledSrc(srcKey);
            }
        },
        [srcKey],
    );

    return (
        <>
            {!isLoaded && (
                <span
                    aria-hidden="true"
                    className={cn(
                        "shimmer pointer-events-none absolute inset-0 block",
                        shimmerTone === "dark" && "shimmer-dark",
                        shimmerClassName,
                    )}
                />
            )}
            <Image
                ref={handleImgRef}
                src={src}
                alt={alt}
                onLoad={(event) => {
                    setSettledSrc(srcKey);
                    onLoad?.(event);
                }}
                onError={(event) => {
                    setSettledSrc(srcKey);
                    onError?.(event);
                }}
                className={cn(
                    "transition-opacity duration-300",
                    isLoaded ? "opacity-100" : "opacity-0",
                    className,
                )}
                {...props}
            />
        </>
    );
}

export interface ShimmerNativeImageProps
    extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> {
    src: string;
    shimmerTone?: ShimmerTone;
    shimmerClassName?: string;
}

/**
 * Native `<img>` wrapper with shimmer loading state for arbitrary admin previews
 * and client-side object URLs. Must be rendered inside a `relative overflow-hidden`
 * container.
 */
export function ShimmerNativeImage({
                                       src,
                                       alt = "",
                                       className,
                                       shimmerTone = "default",
                                       shimmerClassName,
                                       onLoad,
                                       onError,
                                       ...props
                                   }: ShimmerNativeImageProps) {
    const [settledSrc, setSettledSrc] = useState<string | null>(null);
    const isLoaded = settledSrc === src;

    const handleImgRef = useCallback(
        (node: HTMLImageElement | null) => {
            if (node && node.complete && node.naturalWidth > 0) {
                setSettledSrc(src);
            }
        },
        [src],
    );

    return (
        <>
            {!isLoaded && (
                <span
                    aria-hidden="true"
                    className={cn(
                        "shimmer pointer-events-none absolute inset-0 block",
                        shimmerTone === "dark" && "shimmer-dark",
                        shimmerClassName,
                    )}
                />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                ref={handleImgRef}
                src={src}
                alt={alt}
                onLoad={(event) => {
                    setSettledSrc(src);
                    onLoad?.(event);
                }}
                onError={(event) => {
                    setSettledSrc(src);
                    onError?.(event);
                }}
                className={cn(
                    "transition-opacity duration-300",
                    isLoaded ? "opacity-100" : "opacity-0",
                    className,
                )}
                {...props}
            />
        </>
    );
}
