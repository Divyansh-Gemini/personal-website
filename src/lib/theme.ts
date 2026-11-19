export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "portfolio-theme";
export const DEFAULT_THEME: Theme = "light";

export function isValidTheme(value: unknown): value is Theme {
    return value === "light" || value === "dark";
}

/**
 * Synchronous inline script injected into <head> to resolve and apply the user's
 * persisted or system theme preference before the browser's first paint.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var s=localStorage.getItem(k);var t=(s==="dark"||s==="light")?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"${DEFAULT_THEME}");document.documentElement.setAttribute("data-theme",t);document.documentElement.style.colorScheme=t;}catch(e){}})();`;
