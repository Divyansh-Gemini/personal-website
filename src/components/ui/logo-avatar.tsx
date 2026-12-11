import {ShimmerImage} from "@/components/ui/shimmer-image";
import {cn} from "@/lib/cn";
import {getInitials} from "@/lib/formatters";

type LogoAvatarSize = "xs" | "sm" | "md" | "lg";
type LogoAvatarShape = "rounded" | "circle";
type LogoAvatarVariant = "framed" | "minimal" | "flush";

const SIZE_CONFIG: Record<
    LogoAvatarSize,
    { box: string; px: number; text: string; rounded: string; padding: string }
> = {
    xs: {
        box: "h-6 w-6",
        px: 24,
        text: "text-[9px]",
        rounded: "rounded-[var(--radius-sm)]",
        padding: "p-0.5",
    },
    sm: {
        box: "h-8 w-8",
        px: 32,
        text: "text-[11px]",
        rounded: "rounded-[var(--radius-md)]",
        padding: "p-1",
    },
    md: {
        box: "h-12 w-12",
        px: 48,
        text: "text-xs",
        rounded: "rounded-[var(--radius-lg)]",
        padding: "p-1",
    },
    lg: {
        box: "h-14 w-14",
        px: 56,
        text: "text-sm",
        rounded: "rounded-[var(--radius-xl)]",
        padding: "p-1.5",
    },
};

interface LogoAvatarProps {
    src: string | null;
    alt: string;
    fallbackLabel: string;
    size?: LogoAvatarSize;
    shape?: LogoAvatarShape;
    variant?: LogoAvatarVariant;
    className?: string;
}

function isSvgSource(src: string): boolean {
    return (
        src.startsWith("data:image/svg+xml") ||
        /\.svg(?:$|[?#])/i.test(src)
    );
}

export function LogoAvatar({
                               src,
                               alt,
                               fallbackLabel,
                               size = "md",
                               shape = "rounded",
                               variant = "framed",
                               className,
                           }: LogoAvatarProps) {
    const {box, px, text, rounded, padding} = SIZE_CONFIG[size];
    const radiusClass = shape === "circle" ? "rounded-full" : rounded;
    const isFramed = variant === "framed";
    const isMinimal = variant === "minimal";

    if (src) {
        return (
            <span
                className={cn(
                    "relative inline-flex shrink-0 items-center justify-center overflow-hidden",
                    isFramed &&
                        "border border-border-logo bg-surface-logo shadow-[var(--shadow-xs)]",
                    isMinimal && "bg-surface-logo",
                    box,
                    radiusClass,
                    className,
                )}
            >
                <ShimmerImage
                    src={src}
                    alt={alt}
                    width={px}
                    height={px}
                    unoptimized={isSvgSource(src)}
                    className={cn(
                        "h-full w-full object-contain",
                        isFramed && padding,
                        isMinimal && "p-px",
                    )}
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
