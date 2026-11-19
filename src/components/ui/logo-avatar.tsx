import Image from "next/image";
import {cn} from "@/lib/cn";
import {getInitials} from "@/lib/formatters";

type LogoAvatarSize = "xs" | "sm" | "md" | "lg";
type LogoAvatarShape = "rounded" | "circle";

const SIZE_CONFIG: Record<LogoAvatarSize, { box: string; px: number; text: string }> = {
    xs: {box: "h-5 w-5", px: 20, text: "text-[9px]"},
    sm: {box: "h-8 w-8", px: 32, text: "text-[11px]"},
    md: {box: "h-12 w-12", px: 48, text: "text-xs"},
    lg: {box: "h-14 w-14", px: 56, text: "text-sm"},
};

interface LogoAvatarProps {
    src: string | null;
    alt: string;
    fallbackLabel: string;
    size?: LogoAvatarSize;
    shape?: LogoAvatarShape;
    className?: string;
}

export function LogoAvatar({
                               src,
                               alt,
                               fallbackLabel,
                               size = "md",
                               shape = "rounded",
                               className,
                           }: LogoAvatarProps) {
    const {box, px, text} = SIZE_CONFIG[size];
    const radiusClass =
        shape === "circle" ? "rounded-full" : "rounded-[var(--radius-lg)]";

    if (src) {
        return (
            <span
                className={cn(
                    "relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-border-subtle bg-surface-elevated",
                    box,
                    radiusClass,
                    className,
                )}
            >
        <Image
            src={src}
            alt={alt}
            width={px}
            height={px}
            className="h-full w-full object-contain p-0.5"
        />
      </span>
        );
    }

    return (
        <span
            aria-hidden="true"
            className={cn(
                "inline-flex shrink-0 items-center justify-center border border-border-default bg-surface-subtle font-bold tracking-tight text-ink-secondary select-none",
                box,
                radiusClass,
                text,
                className,
            )}
        >
      {getInitials(fallbackLabel)}
    </span>
    );
}
