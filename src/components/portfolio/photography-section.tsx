import {Container} from "@/components/ui/container";
import {SectionHeading} from "@/components/ui/section-heading";
import {PhotoGrid} from "@/components/portfolio/photo-grid";
import type {Photo} from "@/types/portfolio";

interface PhotographySectionProps {
    title: string;
    photos: Photo[];
}

export function PhotographySection({title, photos}: PhotographySectionProps) {
    if (photos.length === 0) {
        return null;
    }

    return (
        <section
            id="photography"
            aria-labelledby="photography-heading"
            className="my-8 border-y border-border-subtle/20 bg-surface-photo-band py-16 text-ink-on-photo-band sm:my-12 sm:py-20"
        >
            <Container>
                <SectionHeading
                    id="photography-heading"
                    title={title}
                    variant="photography"
                    actionHref="/photography"
                    actionLabel="View all"
                />

                <PhotoGrid photos={photos} variant="featured"/>
            </Container>
        </section>
    );
}
