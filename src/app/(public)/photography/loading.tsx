import {Container} from "@/components/ui/container";
import {Skeleton} from "@/components/ui/skeleton";

export default function PhotographyLoading() {
    return (
        <section className="py-10 sm:py-16">
            <Container>
                <Skeleton className="mb-8 h-4 w-28"/>
                <Skeleton className="mb-3 h-10 w-52"/>
                <Skeleton className="mb-10 h-4 w-80"/>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({length: 6}).map((_, index) => (
                        <div
                            key={index}
                            className="overflow-hidden rounded-[var(--radius-xl)] border border-border-subtle bg-surface-page"
                        >
                            <Skeleton className="aspect-[4/3] w-full rounded-none"/>
                            <div className="space-y-2 p-4">
                                <Skeleton className="h-5 w-2/3"/>
                                <Skeleton className="h-3 w-1/2"/>
                            </div>
                        </div>
                    ))}
                </div>
            </Container>
        </section>
    );
}
