import {GlobeIcon, LinkedinLogoIcon} from "@phosphor-icons/react/ssr";
import {
    siGithub,
    siMedium,
    siStackoverflow,
    siX,
    type SimpleIcon,
} from "simple-icons";
import {cn} from "@/lib/cn";
import type {SocialPlatform} from "@/types/portfolio";

const SIMPLE_ICON_MAP: Partial<Record<SocialPlatform, SimpleIcon>> = {
    github: siGithub,
    x: siX,
    stackoverflow: siStackoverflow,
    medium: siMedium,
};

interface BrandIconProps {
    platform: SocialPlatform;
    size?: number;
    className?: string;
}

/**
 * Renders social/brand icons using Simple Icons where available,
 * falling back to Phosphor Icons for LinkedIn (removed from Simple Icons v13+)
 * and generic web links.
 */
export function BrandIcon({
                              platform,
                              size = 18,
                              className,
                          }: BrandIconProps) {
    const icon = SIMPLE_ICON_MAP[platform];

    if (icon) {
        return (
            <svg
                role="img"
                aria-hidden="true"
                viewBox="0 0 24 24"
                width={size}
                height={size}
                fill="currentColor"
                className={cn("shrink-0", className)}
            >
                <path d={icon.path}/>
            </svg>
        );
    }

    if (platform === "linkedin") {
        return (
            <LinkedinLogoIcon
                size={size + 2}
                weight="fill"
                aria-hidden="true"
                className={cn("shrink-0", className)}
            />
        );
    }

    return (
        <GlobeIcon
            size={size}
            weight="regular"
            aria-hidden="true"
            className={cn("shrink-0", className)}
        />
    );
}
