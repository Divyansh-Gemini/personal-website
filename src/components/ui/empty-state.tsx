import type {ReactNode} from "react";
import {cn} from "@/lib/cn";

interface EmptyStateProps {
    icon?: ReactNode;
    title: string;
    description?: string;
    action?: ReactNode;
    className?: string;
}

export function EmptyState({
                               icon,
                               title,
                               description,
                               action,
                               className,
                           }: EmptyStateProps) {
    return (
        <div
            className={cn(
                "flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-border-default bg-surface-elevated px-6 py-12 text-center",
                className,
            )}
        >
            {icon && (
                <div
                    aria-hidden="true"
                    className="mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--radius-lg)] border border-border-subtle bg-surface-page text-ink-muted"
                >
                    {icon}
                </div>
            )}
            <p className="text-sm font-semibold text-ink-primary">{title}</p>
            {description && (
                <p className="mt-1 max-w-md text-xs text-ink-muted">{description}</p>
            )}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
