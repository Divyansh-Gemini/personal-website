import type {ReactNode} from "react";
import {Navbar} from "@/components/portfolio/navbar";
import {Footer} from "@/components/portfolio/footer";
import {
    getPublicNavigationSections,
    getSiteSettings,
} from "@/lib/data/portfolio";

export default async function PublicLayout({
                                               children,
                                           }: {
    children: ReactNode;
}) {
    const [settings, sections] = await Promise.all([
        getSiteSettings(),
        getPublicNavigationSections(),
    ]);

    return (
        <div className="flex min-h-screen flex-col">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[var(--radius-md)] focus:bg-surface-inverted focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-ink-inverted"
            >
                Skip to main content
            </a>

            <Navbar siteName={settings.name} sections={sections}/>

            <main id="main-content" className="flex-1">
                {children}
            </main>

            <Footer settings={settings}/>
        </div>
    );
}
