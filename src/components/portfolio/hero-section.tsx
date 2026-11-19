import Image from "next/image";
import Link from "next/link";
import {ArrowCircleDownIcon, ArrowUpRightIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {
    ExternalLinkButton,
    InternalLinkButton,
} from "@/components/ui/button";
import {getInitials} from "@/lib/formatters";
import type {HeroContent} from "@/types/portfolio";

interface HeroSectionProps {
    hero: HeroContent;
    nextSectionId?: string | null;
}

function isExternalUrl(url: string): boolean {
    return /^https?:\/\//i.test(url);
}

export function HeroSection({hero, nextSectionId}: HeroSectionProps) {
    const headline = `${hero.greeting} ${hero.name}.`;

    return (
        <section
            id="hero"
            aria-label="Introduction"
            className="pt-12 pb-10 sm:pt-20 sm:pb-16"
        >
            <Container>
                <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,1fr)_auto] md:gap-14">
                    <div className="order-2 md:order-1">
                        <h1 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl lg:text-[2.125rem] lg:leading-[1.2]">
                            {headline}
                        </h1>

                        <p className="mt-2 text-base font-medium text-ink-secondary sm:text-lg">
                            {hero.professionalTitle}
                        </p>

                        <p className="mt-5 max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm sm:leading-relaxed">
                            {hero.description}
                        </p>

                        {hero.resumeUrl && (
                            <div className="mt-7">
                                {isExternalUrl(hero.resumeUrl) ? (
                                    <ExternalLinkButton
                                        href={hero.resumeUrl}
                                        variant="outline"
                                        size="sm"
                                        className="rounded-[var(--radius-md)] px-3.5"
                                    >
                                        <span>Resume</span>
                                        <ArrowUpRightIcon
                                            size={14}
                                            weight="bold"
                                            aria-hidden="true"
                                        />
                                    </ExternalLinkButton>
                                ) : (
                                    <InternalLinkButton
                                        href={hero.resumeUrl}
                                        variant="outline"
                                        size="sm"
                                        className="rounded-[var(--radius-md)] px-3.5"
                                    >
                                        <span>Resume</span>
                                        <ArrowUpRightIcon
                                            size={14}
                                            weight="bold"
                                            aria-hidden="true"
                                        />
                                    </InternalLinkButton>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="order-1 flex justify-start md:order-2 md:justify-end">
                        <div
                            className="relative h-48 w-48 overflow-hidden rounded-[var(--radius-2xl)] border border-border-subtle bg-surface-subtle shadow-[var(--shadow-sm)] sm:h-60 sm:w-60 md:h-68 md:w-68">
                            {hero.profileImageUrl ? (
                                <Image
                                    src={hero.profileImageUrl}
                                    alt={hero.profileImageAlt}
                                    fill
                                    priority
                                    sizes="(max-width: 640px) 192px, (max-width: 768px) 240px, 272px"
                                    className="object-cover"
                                />
                            ) : (
                                <div
                                    className="flex h-full w-full items-center justify-center bg-dot-grid text-3xl font-bold text-ink-muted">
                                    {getInitials(hero.name)}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {nextSectionId && (
                    <div className="mt-14 flex justify-center sm:mt-20">
                        <Link
                            href={`#${nextSectionId}`}
                            className="group inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink-primary"
                        >
                            <span>scroll to explore</span>
                            <ArrowCircleDownIcon
                                size={15}
                                weight="regular"
                                aria-hidden="true"
                                className="transition-transform duration-150 group-hover:translate-y-0.5"
                            />
                        </Link>
                    </div>
                )}
            </Container>
        </section>
    );
}
