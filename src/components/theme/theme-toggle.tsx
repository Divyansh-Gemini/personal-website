"use client";

import {MoonIcon, SunIcon} from "@phosphor-icons/react";
import {useTheme} from "@/components/theme/theme-provider";
import {cn} from "@/lib/cn";

interface ThemeToggleProps {
    className?: string;
}

export function ThemeToggle({className}: ThemeToggleProps) {
    const {theme, toggleTheme} = useTheme();
    const isDark = theme === "dark";

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            title={isDark ? "Switch to light theme" : "Switch to dark theme"}
            className={cn(
                "inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface-page text-ink-secondary transition-colors hover:border-border-default hover:bg-surface-subtle hover:text-ink-primary cursor-pointer",
                className,
            )}
        >
            <SunIcon
                size={18}
                weight="regular"
                aria-hidden="true"
                className="hidden dark:block"
            />
            <MoonIcon
                size={18}
                weight="regular"
                aria-hidden="true"
                className="block dark:hidden"
            />
        </button>
    );
}
