"use client";

import {useId} from "react";
import {cn} from "@/lib/cn";

export interface SwitchProps {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    label?: string;
    description?: string;
    disabled?: boolean;
    id?: string;
    className?: string;
    "aria-label"?: string;
}

export function Switch({
                           checked,
                           onCheckedChange,
                           label,
                           description,
                           disabled = false,
                           id,
                           className,
                           "aria-label": ariaLabel,
                       }: SwitchProps) {
    const generatedId = useId();
    const switchId = id ?? generatedId;

    return (
        <div className={cn("flex items-center justify-between gap-3", className)}>
            {(label || description) && (
                <div className="min-w-0">
                    {label && (
                        <label
                            htmlFor={switchId}
                            className={cn(
                                "block text-xs font-medium text-ink-primary",
                                disabled ? "opacity-60" : "cursor-pointer",
                            )}
                        >
                            {label}
                        </label>
                    )}
                    {description && (
                        <p className="mt-0.5 text-[11px] text-ink-muted">{description}</p>
                    )}
                </div>
            )}

            <button
                id={switchId}
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={!label ? ariaLabel : undefined}
                disabled={disabled}
                onClick={() => onCheckedChange(!checked)}
                className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
                    checked
                        ? "border-transparent bg-surface-inverted"
                        : "border-border-default bg-surface-subtle",
                )}
            >
        <span
            aria-hidden="true"
            className={cn(
                "pointer-events-none block h-3.5 w-3.5 rounded-full transition-transform duration-150",
                checked
                    ? "translate-x-[1.125rem] bg-ink-inverted"
                    : "translate-x-0.5 bg-ink-muted",
            )}
        />
            </button>
        </div>
    );
}
