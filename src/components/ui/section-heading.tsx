import Link from "next/link";
import {ArrowRightIcon} from "@phosphor-icons/react/ssr";
import {cn} from "@/lib/cn";

interface SectionHeadingProps {
    title: string;
    id?: string;
    variant?: "default" | "photography";
    actionHref?: string;
    actionLabel?: string;
    className?: string;
}

export function SectionHeading({
                                   title,
                                   id,
                                   variant = "default",
                                   actionHref,
                                   actionLabel = "View all",
                                   className,
                               }: SectionHeadingProps) {
    const isPhotography = variant === "photography";
    const formattedTitle = title.startsWith("#") ? title : `#${title}`;

    return (
        <div
            className={cn(
                "mb-8 flex items-baseline justify-between gap-4 sm:mb-10",
                className,
            )}
        >
            <h2
                id={id}
                className={cn(
                    "tracking-tight",
                    isPhotography
                        ? "font-photography text-3xl font-normal italic text-ink-on-photo-band sm:text-4xl"
                        : "text-xl font-bold text-ink-primary sm:text-2xl",
                )}
            >
                {formattedTitle}
            </h2>

            {actionHref && (
                <Link
                    href={actionHref}
                    className={cn(
                        "group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium transition-colors",
                        isPhotography
                            ? "font-photography text-lg italic text-ink-on-photo-band hover:text-ink-on-photo-band-muted"
                            : "text-ink-primary hover:text-ink-secondary",
                    )}
                >
                    <span>{actionLabel}</span>
                    <ArrowRightIcon
                        size={16}
                        weight="bold"
                        aria-hidden="true"
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                </Link>
            )}
        </div>
    );
}
