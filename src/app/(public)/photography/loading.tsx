import {Container} from "@/components/ui/container";
import {Skeleton} from "@/components/ui/skeleton";

const SKELETON_ASPECTS = [
    "aspect-[4/3]",
    "aspect-[3/4]",
    "aspect-[4/3]",
    "aspect-[3/4]",
    "aspect-[3/4]",
    "aspect-[4/3]",
    "aspect-[3/4]",
    "aspect-[4/3]",
] as const;

export default function PhotographyLoading() {
    return (
        <section className="py-10 sm:py-16">
            <Container size="wide">
                <Skeleton className="mb-8 h-4 w-28"/>
                <Skeleton className="mb-3 h-10 w-52"/>
                <Skeleton className="mb-10 h-4 w-80"/>

                <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {SKELETON_ASPECTS.map((aspectClass, index) => (
                        <div
                            key={index}
                            className="overflow-hidden rounded-[var(--radius-xl)] border border-border-subtle bg-surface-page"
                        >
                            <Skeleton className={`${aspectClass} w-full rounded-none`}/>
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
