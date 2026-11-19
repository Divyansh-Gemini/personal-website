import {Container} from "@/components/ui/container";
import {Skeleton} from "@/components/ui/skeleton";

export default function ProjectsLoading() {
    return (
        <section className="py-10 sm:py-16">
            <Container>
                <Skeleton className="mb-8 h-4 w-28"/>
                <Skeleton className="mb-3 h-8 w-44"/>
                <Skeleton className="mb-10 h-4 w-72"/>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({length: 6}).map((_, index) => (
                        <div
                            key={index}
                            className="overflow-hidden rounded-[var(--radius-xl)] border border-border-subtle bg-surface-page"
                        >
                            <Skeleton className="aspect-[16/10] w-full rounded-none"/>
                            <div className="space-y-3 p-5">
                                <Skeleton className="h-5 w-1/2"/>
                                <Skeleton className="h-3.5 w-full"/>
                                <Skeleton className="h-3.5 w-4/5"/>
                                <div className="flex gap-2 pt-2">
                                    <Skeleton className="h-7 w-20"/>
                                    <Skeleton className="h-7 w-24"/>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </Container>
        </section>
    );
}
