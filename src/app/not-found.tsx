import {ArrowLeftIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {InternalLinkButton} from "@/components/ui/button";

export default function NotFound() {
    return (
        <main className="flex flex-1 items-center justify-center py-24">
            <Container className="flex flex-col items-center text-center">
                <p className="text-xs font-semibold tracking-widest text-ink-muted uppercase">
                    404
                </p>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
                    Page not found
                </h1>
                <p className="mt-3 max-w-md text-xs leading-relaxed text-ink-secondary sm:text-sm">
                    The page you are looking for does not exist or is currently hidden.
                </p>
                <div className="mt-8">
                    <InternalLinkButton href="/" variant="primary" size="md">
                        <ArrowLeftIcon size={15} weight="bold" aria-hidden="true"/>
                        <span>Back to home</span>
                    </InternalLinkButton>
                </div>
            </Container>
        </main>
    );
}
