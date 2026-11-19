import Link from "next/link";
import type {
    AnchorHTMLAttributes,
    ButtonHTMLAttributes,
    ComponentProps,
    ReactNode,
} from "react";
import {cn} from "@/lib/cn";

export type ButtonVariant = "primary" | "outline" | "ghost" | "danger";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";

const BASE_CLASSES =
    "inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap rounded-[var(--radius-md)] transition-colors duration-150 cursor-pointer disabled:pointer-events-none disabled:opacity-50 select-none";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
    primary:
        "bg-surface-inverted text-ink-inverted border border-transparent hover:bg-surface-inverted-hover",
    outline:
        "bg-surface-page text-ink-primary border border-border-default hover:border-border-strong hover:bg-surface-subtle",
    ghost:
        "bg-transparent text-ink-secondary border border-transparent hover:bg-surface-subtle hover:text-ink-primary",
    danger:
        "bg-status-error-bg text-status-error-ink border border-status-error-border hover:opacity-90",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
    xs: "h-7 px-2.5 text-xs",
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 text-sm",
    lg: "h-11 px-5 text-sm",
    icon: "h-9 w-9 p-0",
};

export function buttonClasses({
                                  variant = "outline",
                                  size = "md",
                                  className,
                              }: {
    variant?: ButtonVariant;
    size?: ButtonSize;
    className?: string;
} = {}): string {
    return cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    isLoading?: boolean;
}

export function Button({
                           variant = "primary",
                           size = "md",
                           isLoading = false,
                           disabled,
                           className,
                           children,
                           type = "button",
                           ...props
                       }: ButtonProps) {
    return (
        <button
            type={type}
            disabled={disabled || isLoading}
            aria-busy={isLoading || undefined}
            className={buttonClasses({variant, size, className})}
            {...props}
        >
            {children}
        </button>
    );
}

export interface ExternalLinkButtonProps
    extends AnchorHTMLAttributes<HTMLAnchorElement> {
    href: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    children: ReactNode;
}

export function ExternalLinkButton({
                                       href,
                                       variant = "outline",
                                       size = "sm",
                                       className,
                                       children,
                                       target = "_blank",
                                       rel = "noopener noreferrer",
                                       ...props
                                   }: ExternalLinkButtonProps) {
    return (
        <a
            href={href}
            target={target}
            rel={rel}
            className={buttonClasses({variant, size, className})}
            {...props}
        >
            {children}
        </a>
    );
}

export interface InternalLinkButtonProps extends ComponentProps<typeof Link> {
    variant?: ButtonVariant;
    size?: ButtonSize;
}

export function InternalLinkButton({
                                       variant = "outline",
                                       size = "sm",
                                       className,
                                       ...props
                                   }: InternalLinkButtonProps) {
    return (
        <Link
            className={buttonClasses({variant, size, className})}
            {...props}
        />
    );
}
