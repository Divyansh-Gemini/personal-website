import {Container} from "@/components/ui/container";
import {Skeleton} from "@/components/ui/skeleton";

export default function PhotoDetailLoading() {
    return (
        <article className="py-10 sm:py-14">
            <Container>
                <Skeleton className="mb-8 h-4 w-36"/>
                <Skeleton className="aspect-[16/10] w-full rounded-[var(--radius-2xl)]"/>
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="space-y-3">
                        <Skeleton className="h-9 w-72"/>
                        <Skeleton className="h-4 w-full max-w-lg"/>
                        <Skeleton className="h-4 w-3/4 max-w-md"/>
                    </div>
                    <Skeleton className="h-52 w-full rounded-[var(--radius-xl)]"/>
                </div>
            </Container>
        </article>
    );
}
