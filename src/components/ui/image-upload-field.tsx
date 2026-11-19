"use client";

import {useId, useRef, useState, type ChangeEvent} from "react";
import {
    CheckCircleIcon,
    ImageIcon,
    TrashIcon,
    UploadSimpleIcon,
} from "@phosphor-icons/react";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/cn";

const ALLOWED_IMAGE_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp|avif)$/i;
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export interface ImageUploadFieldProps {
    label: string;
    value: string | null;
    onChange: (previewUrl: string | null, file?: File | null) => void;
    helperText?: string;
    error?: string;
    required?: boolean;
    maxSizeBytes?: number;
    aspectClassName?: string;
    previewObjectFit?: "cover" | "contain";
    allowRemove?: boolean;
    disabled?: boolean;
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Controlled image upload input with type/size validation, instant preview,
 * and lossless-compression preparation status (ready to wire to Supabase Storage).
 */
export function ImageUploadField({
                                     label,
                                     value,
                                     onChange,
                                     helperText = "PNG, JPG, WebP, or AVIF up to 10 MB. Lossless compression is applied before upload.",
                                     error,
                                     required = false,
                                     maxSizeBytes = DEFAULT_MAX_BYTES,
                                     aspectClassName = "h-28 w-28",
                                     previewObjectFit = "cover",
                                     allowRemove = true,
                                     disabled = false,
                                 }: ImageUploadFieldProps) {
    const inputId = useId();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [localError, setLocalError] = useState<string | null>(null);
    const [fileSummary, setFileSummary] = useState<string | null>(null);

    const displayedError = error ?? localError;

    function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (!file) return;

        setLocalError(null);

        if (
            !ALLOWED_IMAGE_TYPES.has(file.type) ||
            !ALLOWED_EXTENSIONS.test(file.name)
        ) {
            setLocalError(
                "Unsupported file format. Please select a PNG, JPG, WebP, or AVIF image.",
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

        const objectUrl = URL.createObjectURL(file);
        setFileSummary(`${file.name} (${formatFileSize(file.size)})`);
        onChange(objectUrl, file);
        event.target.value = "";
    }

    function handleRemove() {
        setLocalError(null);
        setFileSummary(null);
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
                        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-lg)] border border-border-default bg-surface-elevated",
                        aspectClassName,
                    )}
                >
                    {value ? (
                        // Using standard <img> for arbitrary client-side blob: previews and local assets
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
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
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <input
                        ref={fileInputRef}
                        id={inputId}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/avif"
                        onChange={handleFileChange}
                        disabled={disabled}
                        className="sr-only"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={disabled}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <UploadSimpleIcon size={14} weight="bold" aria-hidden="true"/>
                            <span>{value ? "Replace image" : "Upload image"}</span>
                        </Button>

                        {value && allowRemove && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={disabled}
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
                            <span className="truncate">
                Ready for lossless upload: {fileSummary}
              </span>
                        </p>
                    )}

                    {displayedError ? (
                        <p role="alert" className="text-xs text-status-error-ink">
                            {displayedError}
                        </p>
                    ) : (
                        <p className="text-[11px] leading-relaxed text-ink-muted">
                            {helperText}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
