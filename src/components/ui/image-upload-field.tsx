"use client";

import {useEffect, useId, useRef, useState, type ChangeEvent} from "react";
import {
    CheckCircleIcon,
    CircleNotchIcon,
    ImageIcon,
    TrashIcon,
    UploadSimpleIcon,
} from "@phosphor-icons/react";
import {Button} from "@/components/ui/button";
import {ShimmerNativeImage} from "@/components/ui/shimmer-image";
import {cn} from "@/lib/cn";
import {
    allowsSvgForCategory,
    getAllowedMimeTypesForCategory,
    MAX_MEDIA_FILE_BYTES,
    SVG_MIME_TYPE,
    type MediaCategory,
} from "@/lib/media/categories";
import {cleanupUnusedUploads} from "@/lib/media/client";
import type {ExtractedPhotoMetadata} from "@/lib/media/types";
import type {PendingUploadTracker} from "@/lib/media/use-pending-uploads";

const ALLOWED_RASTER_EXTENSIONS = /\.(jpe?g|png|webp|avif)$/i;
const ALLOWED_LOGO_EXTENSIONS = /\.(jpe?g|png|webp|avif|svg)$/i;
const SVG_EXTENSION = /\.svg$/i;

export interface UploadedImageMeta {
    url: string;
    path: string;
    width: number;
    height: number;
    exif?: ExtractedPhotoMetadata;
}

export interface ImageUploadFieldProps {
    label: string;
    value: string | null;
    onChange: (url: string | null, file?: File | null) => void;
    onUploadComplete?: (meta: UploadedImageMeta) => void;
    pendingUploads?: PendingUploadTracker;
    uploadCategory?: MediaCategory;
    helperText?: string;
    error?: string;
    required?: boolean;
    maxSizeBytes?: number;
    aspectClassName?: string;
    previewObjectFit?: "cover" | "contain";
    allowRemove?: boolean;
    disabled?: boolean;
}

interface UploadResponsePayload {
    ok?: boolean;
    url?: string;
    path?: string;
    width?: number;
    height?: number;
    originalSize?: number;
    compressedSize?: number;
    exif?: ExtractedPhotoMetadata;
    error?: string;
}

async function parseUploadResponse(
    response: Response,
): Promise<UploadResponsePayload> {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
        try {
            return (await response.json()) as UploadResponsePayload;
        } catch {
            return {};
        }
    }
    return {};
}

function getUploadHttpErrorMessage(
    status: number,
    serverError?: string,
): string {
    if (serverError) return serverError;
    if (status === 413) {
        return "Image file is too large for the upload request limit. Please use a smaller image.";
    }
    if (status === 502 || status === 504) {
        return "Image processing timed out on the server. Please try again.";
    }
    return "Image upload failed. Please try again.";
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Controlled image upload input with client validation, server-side magic-byte
 * verification + Sharp WebP conversion, and Supabase Storage upload with
 * automatic cleanup of replaced/discarded draft uploads.
 */
export function ImageUploadField({
                                     label,
                                     value,
                                     onChange,
                                     onUploadComplete,
                                     pendingUploads,
                                     uploadCategory,
                                     helperText,
                                     error,
                                     required = false,
                                     maxSizeBytes = MAX_MEDIA_FILE_BYTES,
                                     aspectClassName = "h-28 w-28",
                                     previewObjectFit = "cover",
                                     allowRemove = true,
                                     disabled = false,
                                 }: ImageUploadFieldProps) {
    const inputId = useId();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const isMountedRef = useRef(true);
    const uploadSessionRef = useRef(0);
    const latestValueRef = useRef<string | null>(value);
    const [localError, setLocalError] = useState<string | null>(null);
    const [fileSummary, setFileSummary] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    useEffect(() => {
        latestValueRef.current = value;
    }, [value]);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    const allowSvg = allowsSvgForCategory(uploadCategory);
    const allowedMimeTypes = getAllowedMimeTypesForCategory(uploadCategory);
    const allowedExtensions = allowSvg
        ? ALLOWED_LOGO_EXTENSIONS
        : ALLOWED_RASTER_EXTENSIONS;
    const resolvedHelperText =
        helperText ??
        (allowSvg
            ? "PNG, JPG, WebP, AVIF, or SVG up to 10 MB. Raster images are converted to WebP before upload."
            : "PNG, JPG, WebP, or AVIF up to 10 MB. Converted to WebP before upload.");
    const acceptAttribute = allowSvg
        ? "image/png,image/jpeg,image/webp,image/avif,image/svg+xml,.svg"
        : "image/png,image/jpeg,image/webp,image/avif";

    const displayedError = error ?? localError;
    const isDisabled = disabled || isUploading;

    async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (!file) return;

        setLocalError(null);

        const isSvgByName = allowSvg && SVG_EXTENSION.test(file.name);
        const hasValidMime =
            allowedMimeTypes.has(file.type) ||
            (isSvgByName && (file.type === "" || file.type === SVG_MIME_TYPE));

        if (!hasValidMime || !allowedExtensions.test(file.name)) {
            setLocalError(
                allowSvg
                    ? "Unsupported file format. Please select a PNG, JPG, WebP, AVIF, or SVG image."
                    : "Unsupported file format. Please select a PNG, JPG, WebP, or AVIF image.",
            );
            event.target.value = "";
            return;
        }

        if (file.size > maxSizeBytes) {
            setLocalError(
                `File exceeds the ${formatFileSize(maxSizeBytes)} size limit.`,
            );
            event.target.value = "";
            return;
        }

        event.target.value = "";

        if (!uploadCategory) {
            const objectUrl = URL.createObjectURL(file);
            setFileSummary(`${file.name} (${formatFileSize(file.size)})`);
            onChange(objectUrl, file);
            return;
        }

        const sessionId = ++uploadSessionRef.current;
        setIsUploading(true);
        setFileSummary(null);

        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("category", uploadCategory);

            const response = await fetch("/api/admin/upload", {
                method: "POST",
                body: formData,
            });

            const payload = await parseUploadResponse(response);

            // If the dialog was closed/cancelled or superseded while uploading, clean up immediately.
            if (!isMountedRef.current || sessionId !== uploadSessionRef.current) {
                if (response.ok && payload.ok && (payload.path || payload.url)) {
                    void cleanupUnusedUploads([payload.path || payload.url]);
                }
                return;
            }

            // Graceful local preview fallback only when Supabase env vars are not configured yet
            if (response.status === 503) {
                const objectUrl = URL.createObjectURL(file);
                setFileSummary(`${file.name} (${formatFileSize(file.size)})`);
                onChange(objectUrl, file);
                return;
            }

            if (!response.ok || !payload.ok || !payload.url) {
                setLocalError(
                    getUploadHttpErrorMessage(response.status, payload.error),
                );
                return;
            }

            const previousValue = latestValueRef.current;
            if (previousValue && previousValue !== payload.url) {
                pendingUploads?.discardTarget(previousValue);
            }
            pendingUploads?.trackUpload(payload.url);

            const sizeNote =
                typeof payload.originalSize === "number" &&
                typeof payload.compressedSize === "number"
                    ? payload.compressedSize < payload.originalSize
                        ? `${formatFileSize(payload.originalSize)} → ${formatFileSize(payload.compressedSize)}`
                        : `${formatFileSize(payload.compressedSize)} (original kept)`
                    : formatFileSize(file.size);

            setFileSummary(`Uploaded (${sizeNote})`);
            onChange(payload.url, file);
            onUploadComplete?.({
                url: payload.url,
                path: payload.path ?? "",
                width: payload.width ?? 1200,
                height: payload.height ?? 900,
                ...(payload.exif ? {exif: payload.exif} : {}),
            });
        } catch {
            if (isMountedRef.current && sessionId === uploadSessionRef.current) {
                setLocalError("Network error while uploading image. Please try again.");
            }
        } finally {
            if (isMountedRef.current && sessionId === uploadSessionRef.current) {
                setIsUploading(false);
            }
        }
    }

    function handleRemove() {
        uploadSessionRef.current += 1;
        setLocalError(null);
        setFileSummary(null);
        if (latestValueRef.current) {
            pendingUploads?.discardTarget(latestValueRef.current);
        }
        onChange(null, null);
    }

    return (
        <div className="flex flex-col gap-2">
            <label htmlFor={inputId} className="text-xs font-medium text-ink-primary">
                {label}
                {required && (
                    <span aria-hidden="true" className="ml-0.5 text-status-error-solid">
            *
          </span>
                )}
            </label>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div
                    className={cn(
                        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-lg)] border",
                        value && previewObjectFit === "contain"
                            ? "border-border-logo bg-surface-logo"
                            : "border-border-default bg-surface-elevated",
                        aspectClassName,
                    )}
                >
                    {value ? (
                        <ShimmerNativeImage
                            src={value}
                            alt={`${label} preview`}
                            className={cn(
                                "h-full w-full",
                                previewObjectFit === "contain"
                                    ? "object-contain p-1.5"
                                    : "object-cover",
                            )}
                        />
                    ) : (
                        <div className="flex flex-col items-center gap-1 text-ink-muted">
                            <ImageIcon size={22} aria-hidden="true"/>
                            <span className="text-[10px]">No image</span>
                        </div>
                    )}

                    {isUploading && (
                        <div
                            className="absolute inset-0 flex items-center justify-center bg-surface-page/75 backdrop-blur-[1px]">
                            <CircleNotchIcon
                                size={20}
                                weight="bold"
                                aria-hidden="true"
                                className="animate-spin text-ink-primary"
                            />
                        </div>
                    )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <input
                        ref={fileInputRef}
                        id={inputId}
                        type="file"
                        accept={acceptAttribute}
                        onChange={handleFileChange}
                        disabled={isDisabled}
                        className="sr-only"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isDisabled}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            {isUploading ? (
                                <>
                                    <CircleNotchIcon
                                        size={14}
                                        weight="bold"
                                        aria-hidden="true"
                                        className="animate-spin"
                                    />
                                    <span>Compressing &amp; uploading...</span>
                                </>
                            ) : (
                                <>
                                    <UploadSimpleIcon size={14} weight="bold" aria-hidden="true"/>
                                    <span>{value ? "Replace image" : "Upload image"}</span>
                                </>
                            )}
                        </Button>

                        {value && allowRemove && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isDisabled}
                                onClick={handleRemove}
                                className="text-status-error-ink hover:bg-status-error-bg hover:text-status-error-ink"
                            >
                                <TrashIcon size={14} aria-hidden="true"/>
                                <span>Remove</span>
                            </Button>
                        )}
                    </div>

                    {fileSummary && !displayedError && (
                        <p className="inline-flex items-center gap-1.5 text-[11px] text-status-success-ink">
                            <CheckCircleIcon size={13} weight="fill" aria-hidden="true"/>
                            <span className="truncate">{fileSummary}</span>
                        </p>
                    )}

                    {displayedError ? (
                        <p role="alert" className="text-xs text-status-error-ink">
                            {displayedError}
                        </p>
                    ) : (
                        <p className="text-[11px] leading-relaxed text-ink-muted">
                            {resolvedHelperText}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
