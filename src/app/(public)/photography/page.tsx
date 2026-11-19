import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeftIcon, CameraIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {EmptyState} from "@/components/ui/empty-state";
import {PhotoGrid} from "@/components/portfolio/photo-grid";
import {
    getSiteSections,
    getSiteSettings,
    getVisiblePhotos,
} from "@/lib/data/portfolio";

export async function generateMetadata(): Promise<Metadata> {
    const settings = await getSiteSettings();
    return {
        title: "Photography",
        description: `Curated photography collection by ${settings.name}.`,
        alternates: {
            canonical: "/photography",
        },
    };
}

export default async function PhotographyPage() {
    const [sections, photos] = await Promise.all([
        getSiteSections(),
        getVisiblePhotos(),
    ]);

    if (!sections.photography.isVisible) {
        notFound();
    }

    return (
        <section className="py-10 sm:py-16">
            <Container>
                <div className="mb-8">
                    <Link
                        href="/"
                        className="group inline-flex items-center gap-2 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
                    >
                        <ArrowLeftIcon
                            size={14}
                            weight="bold"
                            aria-hidden="true"
                            className="transition-transform duration-150 group-hover:-translate-x-0.5"
                        />
                        <span>Back to home</span>
                    </Link>
                </div>

                <header className="mb-10 space-y-2">
                    <h1 className="font-photography text-4xl font-normal italic text-ink-primary sm:text-5xl">
                        {`#${sections.photography.title.replace(/^#/, "")}`}
                    </h1>
                    <p className="max-w-xl text-xs leading-relaxed text-ink-secondary sm:text-sm">
                        Moments, architecture, light, and places captured through the lens.
                        Select any photograph to view full frame and camera details.
                    </p>
                </header>

                {photos.length === 0 ? (
                    <EmptyState
                        icon={<CameraIcon size={20}/>}
                        title="No photographs published yet"
                        description="Visible photographs will appear here once uploaded."
                    />
                ) : (
                    <PhotoGrid photos={photos} variant="collection"/>
                )}
            </Container>
        </section>
    );
}
