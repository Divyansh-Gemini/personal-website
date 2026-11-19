"use client";

import {useEffect, useState} from "react";
import {ListIcon, XIcon} from "@phosphor-icons/react";
import {SectionLink} from "@/components/portfolio/section-link";
import {cn} from "@/lib/cn";

export interface NavItem {
    key: string;
    label: string;
    href: string;
}

interface MobileNavProps {
    items: NavItem[];
}

export function MobileNav({items}: MobileNavProps) {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsOpen(false);
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen]);

    if (items.length === 0) {
        return null;
    }

    return (
        <div className="md:hidden">
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                aria-controls="mobile-navigation-panel"
                aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface-page text-ink-secondary transition-colors hover:border-border-default hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
            >
                {isOpen ? (
                    <XIcon size={18} weight="bold" aria-hidden="true"/>
                ) : (
                    <ListIcon size={18} weight="bold" aria-hidden="true"/>
                )}
            </button>

            <div
                id="mobile-navigation-panel"
                hidden={!isOpen}
                className={cn(
                    "absolute inset-x-0 top-full border-b border-border-subtle bg-surface-page/95 backdrop-blur-md shadow-[var(--shadow-md)]",
                    isOpen ? "block" : "hidden",
                )}
            >
                <nav
                    aria-label="Mobile navigation"
                    className="mx-auto flex max-w-[var(--container-max)] flex-col gap-1 px-5 py-4 sm:px-8"
                >
                    {items.map((item) => (
                        <SectionLink
                            key={item.key}
                            href={item.href}
                            onClick={() => setIsOpen(false)}
                            className="rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
                        >
                            {item.label}
                        </SectionLink>
                    ))}
                </nav>
            </div>
        </div>
    );
}
