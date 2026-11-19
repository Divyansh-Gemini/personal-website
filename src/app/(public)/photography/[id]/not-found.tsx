import {ArrowLeftIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {InternalLinkButton} from "@/components/ui/button";

export default function PhotoNotFound() {
    return (
        <section className="py-20">
            <Container className="flex flex-col items-center text-center">
                <p className="text-xs font-semibold tracking-widest text-ink-muted uppercase">
                    404
                </p>
                <h1 className="mt-3 font-photography text-3xl italic text-ink-primary sm:text-4xl">
                    Photograph not found
                </h1>
                <p className="mt-3 max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    This photograph may have been moved or is currently hidden from the
                    public gallery.
                </p>
                <div className="mt-8">
                    <InternalLinkButton href="/photography" variant="primary" size="md">
                        <ArrowLeftIcon size={15} weight="bold" aria-hidden="true"/>
                        <span>Back to photography</span>
                    </InternalLinkButton>
                </div>
            </Container>
        </section>
    );
}
