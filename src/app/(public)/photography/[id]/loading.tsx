import Link from "next/link";
import {
    ArrowLeftIcon,
    CaretLeftIcon,
    CaretRightIcon,
} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {Skeleton} from "@/components/ui/skeleton";

export default function PhotoDetailLoading() {
    return (
        <article className="py-5 sm:py-6">
            <Container size="wide">
                {/* Real static chrome: Back + disabled Prev / Next */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                    <Link
                        href="/photography"
                        className="group inline-flex items-center gap-2 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
                    >
                        <ArrowLeftIcon
                            size={14}
                            weight="bold"
                            aria-hidden="true"
                            className="transition-transform duration-150 group-hover:-translate-x-0.5"
                        />
                        <span>Back to photography</span>
                    </Link>

                    <nav
                        aria-label="Photograph navigation"
                        className="flex items-center gap-2"
                    >
                        <button
                            type="button"
                            disabled
                            className="inline-flex h-8 cursor-not-allowed items-center gap-1.5 rounded-[var(--radius-md)] border border-border-subtle bg-surface-page px-3 text-xs font-medium text-ink-muted opacity-45"
                        >
                            <CaretLeftIcon size={13} weight="bold" aria-hidden="true"/>
                            <span>Prev</span>
                        </button>

                        <span className="px-1.5 text-xs tabular-nums text-ink-muted">
                            &mdash; / &mdash;
                        </span>

                        <button
                            type="button"
                            disabled
                            className="inline-flex h-8 cursor-not-allowed items-center gap-1.5 rounded-[var(--radius-md)] border border-border-subtle bg-surface-page px-3 text-xs font-medium text-ink-muted opacity-45"
                        >
                            <span>Next</span>
                            <CaretRightIcon size={13} weight="bold" aria-hidden="true"/>
                        </button>
                    </nav>
                </div>

                {/* Main layout: photo shimmer on left, real card + static heading on right */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
                    <div className="relative h-[52vh] w-full overflow-hidden rounded-[var(--radius-2xl)] border border-border-default bg-surface-photo-band shadow-[var(--shadow-md)] sm:h-[62vh] lg:h-[calc(100dvh-10.5rem)] lg:min-h-[30rem] lg:max-h-[46rem]">
                        <div
                            aria-hidden="true"
                            className="shimmer shimmer-dark absolute inset-0"
                        />
                    </div>

                    <aside
                        aria-label="Photograph details and metadata"
                        className="rounded-[var(--radius-xl)] border border-border-subtle bg-surface-elevated p-5 lg:sticky lg:top-[calc(var(--header-height)+1.25rem)]"
                    >
                        <div>
                            <Skeleton className="h-8 w-3/4"/>
                            <div className="mt-3 space-y-2">
                                <Skeleton className="h-3.5 w-full"/>
                                <Skeleton className="h-3.5 w-5/6"/>
                            </div>
                        </div>

                        <div className="mt-5 border-t border-border-subtle pt-4">
                            <h2 className="mb-2.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                                Details &amp; EXIF
                            </h2>

                            <div className="divide-y divide-border-subtle/70">
                                {Array.from({length: 5}).map((_, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                                    >
                                        <Skeleton className="h-3 w-20"/>
                                        <Skeleton className="h-3.5 w-28"/>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </aside>
                </div>
            </Container>
        </article>
    );
}
