import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeftIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {PhotoCollection} from "@/components/portfolio/photo-collection";
import {
    getSiteSections,
    getSiteSettings,
    getVisiblePhotos,
} from "@/lib/data/portfolio";

export const revalidate = 60;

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
            <Container size="wide">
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

                <PhotoCollection
                    title={sections.photography.title}
                    photos={photos}
                />
            </Container>
        </section>
    );
}
