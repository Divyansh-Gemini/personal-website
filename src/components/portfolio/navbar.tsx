import {Container} from "@/components/ui/container";
import {ThemeToggle} from "@/components/theme/theme-toggle";
import {MobileNav, type NavItem} from "@/components/portfolio/mobile-nav";
import {SectionLink} from "@/components/portfolio/section-link";
import type {SectionKey, SiteSection} from "@/types/portfolio";

const NAV_SECTION_ORDER: Exclude<SectionKey, "hero">[] = [
    "experience",
    "education",
    "projects",
    "photography",
    "achievements",
    "contact",
];

interface NavbarProps {
    siteName: string;
    sections: Record<SectionKey, SiteSection>;
}

export function Navbar({siteName, sections}: NavbarProps) {
    const navItems: NavItem[] = NAV_SECTION_ORDER.filter(
        (key) => sections[key]?.isVisible,
    ).map((key) => ({
        key,
        label: `#${sections[key].title.replace(/^#/, "")}`,
        href: `/#${key}`,
    }));

    return (
        <header className="sticky top-0 z-40 border-b border-border-subtle/70 bg-surface-page/90 backdrop-blur-md">
            <Container className="relative flex h-[var(--header-height)] items-center justify-between gap-4">
                <SectionLink
                    href="/"
                    className="shrink-0 text-sm font-bold tracking-tight text-ink-primary transition-opacity hover:opacity-75 sm:text-base"
                >
                    {`{${siteName}}`}
                </SectionLink>

                <div className="flex items-center gap-3 sm:gap-5">
                    {navItems.length > 0 && (
                        <nav
                            aria-label="Primary navigation"
                            className="hidden items-center gap-5 md:flex lg:gap-6"
                        >
                            {navItems.map((item) => (
                                <SectionLink
                                    key={item.key}
                                    href={item.href}
                                    className="text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
                                >
                                    {item.label}
                                </SectionLink>
                            ))}
                        </nav>
                    )}

                    <ThemeToggle/>
                    <MobileNav items={navItems}/>
                </div>
            </Container>
        </header>
    );
}
