import {CameraIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {SectionHeading} from "@/components/ui/section-heading";
import {PhotoGrid} from "@/components/portfolio/photo-grid";
import type {Photo} from "@/types/portfolio";

interface PhotographySectionProps {
    title: string;
    photos: Photo[];
}

export function PhotographySection({title, photos}: PhotographySectionProps) {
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

                {photos.length === 0 ? (
                    <div
                        className="flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
                        <CameraIcon
                            size={24}
                            aria-hidden="true"
                            className="mb-3 text-ink-on-photo-band-muted"
                        />
                        <p className="font-photography text-xl text-ink-on-photo-band">
                            No featured photographs yet
                        </p>
                        <p className="mt-1 text-xs text-ink-on-photo-band-muted">
                            Photographs marked as visible and featured will appear here.
                        </p>
                    </div>
                ) : (
                    <PhotoGrid photos={photos} variant="featured"/>
                )}
            </Container>
        </section>
    );
}
