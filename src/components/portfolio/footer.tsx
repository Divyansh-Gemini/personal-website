import {SectionLink} from "@/components/portfolio/section-link";
import {Container} from "@/components/ui/container";
import {BrandIcon} from "@/components/ui/brand-icon";
import type {SiteSettings} from "@/types/portfolio";

interface FooterProps {
    settings: SiteSettings;
}

export function Footer({settings}: FooterProps) {
    return (
        <footer className="mt-auto border-t border-border-default bg-surface-page">
            <Container className="py-8 sm:py-10">
                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
                    {/* Identity */}
                    <div className="space-y-1">
                        <SectionLink
                            href="/"
                            className="inline-block text-sm font-bold tracking-tight text-ink-primary transition-opacity hover:opacity-75"
                        >
                            {`{${settings.name}}`}
                        </SectionLink>
                        <p className="text-xs text-ink-secondary">
                            {settings.professionalTitle}
                        </p>
                    </div>

                    {/* Social Links & Email */}
                    <div className="flex flex-col items-start gap-2.5 sm:items-end">
                        {settings.socialLinks.length > 0 && (
                            <ul
                                aria-label="Social links"
                                className="flex flex-wrap items-center gap-3.5"
                            >
                                {settings.socialLinks.map((social) => (
                                    <li key={social.id}>
                                        <a
                                            href={social.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={social.label}
                                            title={social.label}
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-ink-primary transition-colors hover:bg-surface-subtle hover:text-ink-secondary"
                                        >
                                            <BrandIcon platform={social.platform} size={17}/>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {settings.email && (
                            <a
                                href={`mailto:${settings.email}`}
                                className="text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
                            >
                                {settings.email}
                            </a>
                        )}
                    </div>
                </div>

                <hr className="my-6 border-border-subtle"/>

                <p className="text-center text-xs text-ink-muted">
                    {settings.copyrightText}
                </p>
            </Container>
        </footer>
    );
}
