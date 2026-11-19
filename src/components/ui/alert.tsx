import {
    CheckCircleIcon,
    InfoIcon,
    WarningCircleIcon,
    WarningIcon,
} from "@phosphor-icons/react/ssr";
import type {ReactNode} from "react";
import {cn} from "@/lib/cn";

export type AlertVariant = "success" | "error" | "warning" | "info";

const VARIANT_STYLES: Record<AlertVariant, string> = {
    success:
        "bg-status-success-bg border-status-success-border text-status-success-ink",
    error: "bg-status-error-bg border-status-error-border text-status-error-ink",
    warning:
        "bg-status-warning-bg border-status-warning-border text-status-warning-ink",
    info: "bg-status-info-bg border-status-info-border text-status-info-ink",
};

const VARIANT_ICONS = {
    success: CheckCircleIcon,
    error: WarningCircleIcon,
    warning: WarningIcon,
    info: InfoIcon,
} as const;

interface AlertProps {
    variant?: AlertVariant;
    title?: string;
    children: ReactNode;
    className?: string;
}

export function Alert({
                          variant = "info",
                          title,
                          children,
                          className,
                      }: AlertProps) {
    const Icon = VARIANT_ICONS[variant];
    const role = variant === "error" || variant === "warning" ? "alert" : "status";

    return (
        <div
            role={role}
            className={cn(
                "flex items-start gap-3 rounded-[var(--radius-lg)] border px-4 py-3 text-xs leading-relaxed",
                VARIANT_STYLES[variant],
                className,
            )}
        >
            <Icon
                size={18}
                weight="fill"
                aria-hidden="true"
                className="mt-0.5 shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-0.5">
                {title && <p className="font-semibold">{title}</p>}
                <div>{children}</div>
            </div>
        </div>
    );
}
