"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useSyncExternalStore,
    type ReactNode,
} from "react";
import {
    DEFAULT_THEME,
    THEME_STORAGE_KEY,
    isValidTheme,
    type Theme,
} from "@/lib/theme";

interface ThemeContextValue {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const listeners = new Set<() => void>();

function emitThemeChange(): void {
    for (const listener of listeners) {
        listener();
    }
}

function subscribeTheme(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

function readClientTheme(): Theme {
    if (typeof window === "undefined") {
        return DEFAULT_THEME;
    }

    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (isValidTheme(stored)) {
            return stored;
        }
    } catch {
        // Ignore storage read restrictions.
    }

    const domTheme = document.documentElement.getAttribute("data-theme");
    if (isValidTheme(domTheme)) {
        return domTheme;
    }

    if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
        return "dark";
    }

    return DEFAULT_THEME;
}

function getServerThemeSnapshot(): Theme {
    return DEFAULT_THEME;
}

function applyThemeToDocument(theme: Theme): void {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
}

export function ThemeProvider({children}: { children: ReactNode }) {
    const theme = useSyncExternalStore(
        subscribeTheme,
        readClientTheme,
        getServerThemeSnapshot,
    );

    // Re-apply after React clears attributes on Strict Mode dev remount.
    // No-op in production where the <head> inline script already set data-theme.
    useLayoutEffect(() => {
        applyThemeToDocument(readClientTheme());
    }, []);

    // Keep tabs synchronized when theme changes in another window.
    useEffect(() => {
        function handleStorage(event: StorageEvent) {
            if (event.key !== THEME_STORAGE_KEY) return;
            const nextTheme = isValidTheme(event.newValue)
                ? event.newValue
                : DEFAULT_THEME;
            applyThemeToDocument(nextTheme);
            emitThemeChange();
        }

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, []);

    const setTheme = useCallback((nextTheme: Theme) => {
        applyThemeToDocument(nextTheme);
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch {
            // Ignore storage write errors.
        }
        emitThemeChange();
    }, []);

    const toggleTheme = useCallback(() => {
        const current = readClientTheme();
        const nextTheme: Theme = current === "dark" ? "light" : "dark";
        setTheme(nextTheme);
    }, [setTheme]);

    const value = useMemo<ThemeContextValue>(
        () => ({theme, setTheme, toggleTheme}),
        [theme, setTheme, toggleTheme],
    );

    return (
        <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    );
}

export function useTheme(): ThemeContextValue {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme must be used within a ThemeProvider.");
    }
    return context;
}
