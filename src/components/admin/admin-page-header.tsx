import type {ReactNode} from "react";
import {cn} from "@/lib/cn";

interface AdminPageHeaderProps {
    title: string;
    description?: string;
    actions?: ReactNode;
    className?: string;
}

export function AdminPageHeader({
                                    title,
                                    description,
                                    actions,
                                    className,
                                }: AdminPageHeaderProps) {
    return (
        <header
            className={cn(
                "mb-6 flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-end",
                className,
            )}
        >
            <div className="min-w-0 space-y-1">
                <h1 className="text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
                    {title}
                </h1>
                {description && (
                    <p className="max-w-2xl text-xs leading-relaxed text-ink-secondary">
                        {description}
                    </p>
                )}
            </div>

            {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {actions}
                </div>
            )}
        </header>
    );
}
