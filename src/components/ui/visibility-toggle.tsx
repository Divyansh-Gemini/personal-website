"use client";

import {useId} from "react";
import {EyeIcon, EyeSlashIcon} from "@phosphor-icons/react";
import {cn} from "@/lib/cn";

export interface VisibilityToggleProps {
    visible: boolean;
    onChange: (visible: boolean) => void;
    itemName?: string;
    label?: string;
    description?: string;
    disabled?: boolean;
    className?: string;
}

export function VisibilityToggle({
                                     visible,
                                     onChange,
                                     itemName,
                                     label,
                                     description,
                                     disabled = false,
                                     className,
                                 }: VisibilityToggleProps) {
    const buttonId = useId();
    const targetName = itemName ?? label ?? "item";
    const ariaLabel = visible ? `Hide ${targetName}` : `Show ${targetName}`;

    const iconButton = (
        <button
            id={buttonId}
            type="button"
            disabled={disabled}
            aria-pressed={visible}
            aria-label={!label ? ariaLabel : undefined}
            title={visible ? "Visible" : "Hidden"}
            onClick={() => onChange(!visible)}
            className={cn(
                "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--focus-ring-offset)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
                visible
                    ? "border-status-success-border bg-status-success-bg text-status-success-ink hover:opacity-85"
                    : "border-dashed border-border-default bg-surface-subtle text-ink-muted hover:border-border-strong hover:text-ink-primary",
                !label && className,
            )}
        >
            {visible ? (
                <EyeIcon size={15} weight="fill" aria-hidden="true"/>
            ) : (
                <EyeSlashIcon size={15} weight="regular" aria-hidden="true"/>
            )}
        </button>
    );

    if (!label && !description) {
        return iconButton;
    }

    return (
        <div className={cn("flex items-center justify-between gap-3", className)}>
            <div className="min-w-0">
                {label && (
                    <label
                        htmlFor={buttonId}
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

            {iconButton}
        </div>
    );
}
