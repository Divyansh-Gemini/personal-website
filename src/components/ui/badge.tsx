import type {HTMLAttributes} from "react";
import {cn} from "@/lib/cn";

export type BadgeVariant =
    | "default"
    | "outline"
    | "success"
    | "error"
    | "warning";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
    default: "bg-surface-subtle text-ink-secondary border-transparent",
    outline: "bg-transparent text-ink-secondary border-border-default",
    success:
        "bg-status-success-bg text-status-success-ink border-status-success-border",
    error: "bg-status-error-bg text-status-error-ink border-status-error-border",
    warning:
        "bg-status-warning-bg text-status-warning-ink border-status-warning-border",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: BadgeVariant;
}

export function Badge({
                          variant = "default",
                          className,
                          ...props
                      }: BadgeProps) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 rounded-(--radius-sm) border px-2 py-0.5 text-xs font-medium",
                VARIANT_CLASSES[variant],
                className,
            )}
            {...props}
        />
    );
}
