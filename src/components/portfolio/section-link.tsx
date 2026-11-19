"use client";

import Link, {type LinkProps} from "next/link";
import {usePathname} from "next/navigation";
import type {AnchorHTMLAttributes, MouseEvent} from "react";

type SectionLinkProps = LinkProps &
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps>;

function shouldSmoothScroll(): ScrollBehavior {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth";
}

/**
 * Navigation link that reliably scrolls to a homepage section (or top of page)
 * even when the target URL/hash matches the current browser URL.
 */
export function SectionLink({
                                href,
                                onClick,
                                ...props
                            }: SectionLinkProps) {
    const pathname = usePathname();

    function handleClick(event: MouseEvent<HTMLAnchorElement>) {
        onClick?.(event);

        if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        if (typeof href !== "string") return;

        // Handle clicking "/" while already on the homepage
        if (href === "/" && pathname === "/") {
            event.preventDefault();
            window.scrollTo({top: 0, behavior: shouldSmoothScroll()});
            if (window.location.hash) {
                window.history.pushState(null, "", "/");
            }
            return;
        }

        // Handle clicking "/#section" or "#section" while already on the homepage
        const hashMatch = /^(?:\/)?#(.+)$/.exec(href);
        if (hashMatch && pathname === "/") {
            const targetId = hashMatch[1];
            const targetElement = document.getElementById(targetId);
            if (targetElement) {
                event.preventDefault();
                targetElement.scrollIntoView({
                    behavior: shouldSmoothScroll(),
                    block: "start",
                });
                const nextHash = `#${targetId}`;
                if (window.location.hash !== nextHash) {
                    window.history.pushState(null, "", nextHash);
                }
            }
        }
    }

    return <Link href={href} onClick={handleClick} {...props} />;
}
