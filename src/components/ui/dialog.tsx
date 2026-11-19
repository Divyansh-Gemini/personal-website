"use client";

import {useEffect, useId, useRef, type ReactNode} from "react";
import {WarningIcon, XIcon} from "@phosphor-icons/react";
import {Button} from "@/components/ui/button";
import {cn} from "@/lib/cn";

export interface DialogProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: "sm" | "md" | "lg" | "xl";
}

const SIZE_CLASSES = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
} as const;

export function Dialog({
                           open,
                           onClose,
                           title,
                           description,
                           children,
                           footer,
                           size = "lg",
                       }: DialogProps) {
    const titleId = useId();
    const descriptionId = useId();
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!open) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        closeButtonRef.current?.focus();

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                event.preventDefault();
                onCloseRef.current();
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
            previouslyFocused?.focus();
        };
    }, [open]);

    if (!open) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--surface-overlay)] p-4 backdrop-blur-[2px] sm:p-6"
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                className={cn(
                    "flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[var(--radius-xl)] border border-border-default bg-surface-page shadow-[var(--shadow-modal)]",
                    SIZE_CLASSES[size],
                )}
            >
                <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="text-sm font-bold text-ink-primary sm:text-base"
                        >
                            {title}
                        </h2>
                        {description && (
                            <p id={descriptionId} className="mt-1 text-xs text-ink-muted">
                                {description}
                            </p>
                        )}
                    </div>

                    <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle text-ink-secondary transition-colors hover:border-border-default hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                    >
                        <XIcon size={16} weight="bold" aria-hidden="true"/>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                    {children}
                </div>

                {footer && (
                    <div
                        className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border-subtle bg-surface-elevated px-5 py-3.5 sm:px-6">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

export interface ConfirmDialogProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    isLoading?: boolean;
}

export function ConfirmDialog({
                                  open,
                                  onClose,
                                  onConfirm,
                                  title,
                                  description,
                                  confirmLabel = "Delete",
                                  cancelLabel = "Cancel",
                                  isLoading = false,
                              }: ConfirmDialogProps) {
    return (
        <Dialog
            open={open}
            onClose={onClose}
            title={title}
            size="sm"
            footer={
                <>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        {cancelLabel}
                    </Button>
                    <Button
                        variant="danger"
                        size="sm"
                        onClick={onConfirm}
                        isLoading={isLoading}
                    >
                        {confirmLabel}
                    </Button>
                </>
            }
        >
            <div className="flex items-start gap-3">
        <span
            aria-hidden="true"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-status-error-border bg-status-error-bg text-status-error-ink"
        >
          <WarningIcon size={18} weight="fill"/>
        </span>
                <p className="text-xs leading-relaxed text-ink-secondary">
                    {description}
                </p>
            </div>
        </Dialog>
    );
}
