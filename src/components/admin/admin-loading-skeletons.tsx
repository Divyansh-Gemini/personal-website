import {Card, CardContent} from "@/components/ui/card";
import {Skeleton} from "@/components/ui/skeleton";
import {cn} from "@/lib/cn";

function AdminHeaderSkeleton({hasAction = false}: { hasAction?: boolean }) {
    return (
        <div
            className="mb-6 flex flex-col gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center sm:justify-between">
            <Skeleton className="h-7 w-48"/>
            {hasAction && (
                <Skeleton className="h-8 w-36 rounded-[var(--radius-md)]"/>
            )}
        </div>
    );
}

export function AdminOverviewSkeleton() {
    return (
        <div aria-busy="true" aria-label="Loading overview">
            <AdminHeaderSkeleton hasAction/>

            <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {Array.from({length: 4}).map((_, index) => (
                        <Card key={index}>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between gap-2">
                                    <Skeleton className="h-3.5 w-24"/>
                                    <Skeleton className="h-4 w-4 rounded-full"/>
                                </div>
                                <div className="space-y-2">
                                    <Skeleton className="h-7 w-16"/>
                                    <Skeleton className="h-3 w-36"/>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                    <Card>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between gap-2">
                                <Skeleton className="h-4 w-36"/>
                                <Skeleton className="h-3.5 w-16"/>
                            </div>
                            <div className="space-y-2.5">
                                {Array.from({length: 5}).map((_, index) => (
                                    <div
                                        key={index}
                                        className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border-subtle p-3"
                                    >
                                        <Skeleton className="h-4 w-28"/>
                                        <Skeleton className="h-6 w-12 rounded-full"/>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between gap-2">
                                <Skeleton className="h-4 w-32"/>
                                <Skeleton className="h-3.5 w-16"/>
                            </div>
                            <div className="space-y-3">
                                {Array.from({length: 3}).map((_, index) => (
                                    <div
                                        key={index}
                                        className="space-y-2 rounded-[var(--radius-lg)] border border-border-subtle p-3.5"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <Skeleton className="h-3.5 w-32"/>
                                            <Skeleton className="h-3 w-16"/>
                                        </div>
                                        <Skeleton className="h-3 w-full"/>
                                        <Skeleton className="h-3 w-4/5"/>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export function AdminListSkeleton({
                                      rows = 4,
                                      avatarShape = "rounded",
                                      showMediaStrip = false,
                                  }: {
    rows?: number;
    avatarShape?: "rounded" | "circle" | "year";
    showMediaStrip?: boolean;
}) {
    return (
        <div aria-busy="true" aria-label="Loading entries">
            <AdminHeaderSkeleton hasAction/>

            <div className="space-y-3">
                {Array.from({length: rows}).map((_, index) => (
                    <Card key={index}>
                        <CardContent className="space-y-4">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-start gap-3.5">
                                    <Skeleton
                                        className={cn(
                                            "shrink-0",
                                            avatarShape === "circle"
                                                ? "h-12 w-12 rounded-full"
                                                : avatarShape === "year"
                                                    ? "mt-0.5 h-8 w-14 rounded-[var(--radius-md)]"
                                                    : "h-12 w-12 rounded-[var(--radius-lg)]",
                                        )}
                                    />
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <Skeleton className="h-4 w-52 max-w-full"/>
                                        <Skeleton className="h-3.5 w-36 max-w-full"/>
                                        <Skeleton className="h-3 w-28"/>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                                    <Skeleton className="h-7 w-14 rounded-[var(--radius-md)]"/>
                                    <Skeleton className="h-7 w-16 rounded-[var(--radius-md)]"/>
                                    <Skeleton className="h-7 w-7 rounded-[var(--radius-md)]"/>
                                </div>
                            </div>

                            {showMediaStrip && (
                                <div className="flex items-center gap-2 border-t border-border-subtle pt-3">
                                    {Array.from({length: 3}).map((__, thumbIndex) => (
                                        <Skeleton
                                            key={thumbIndex}
                                            className="h-12 w-16 rounded-[var(--radius-md)]"
                                        />
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}

export function AdminCardGridSkeleton({
                                          cards = 6,
                                          aspectClassName = "aspect-[2/1]",
                                      }: {
    cards?: number;
    aspectClassName?: string;
}) {
    return (
        <div aria-busy="true" aria-label="Loading items">
            <AdminHeaderSkeleton hasAction/>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({length: cards}).map((_, index) => (
                    <Card key={index} className="overflow-hidden">
                        <Skeleton
                            className={cn("w-full rounded-none", aspectClassName)}
                        />
                        <CardContent className="space-y-3 p-4">
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-2/3"/>
                                <Skeleton className="h-3 w-full"/>
                                <Skeleton className="h-3 w-4/5"/>
                            </div>
                            <div className="flex items-center justify-between border-t border-border-subtle pt-3">
                                <div className="flex items-center gap-1.5">
                                    <Skeleton className="h-7 w-14 rounded-[var(--radius-md)]"/>
                                    <Skeleton className="h-7 w-7 rounded-[var(--radius-md)]"/>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Skeleton className="h-7 w-14 rounded-[var(--radius-md)]"/>
                                    <Skeleton className="h-7 w-7 rounded-[var(--radius-md)]"/>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}

export function AdminHeroSkeleton() {
    return (
        <div aria-busy="true" aria-label="Loading hero editor">
            <AdminHeaderSkeleton/>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
                <div className="space-y-5">
                    <Card>
                        <CardContent className="space-y-4">
                            {Array.from({length: 4}).map((_, index) => (
                                <div key={index} className="space-y-2">
                                    <Skeleton className="h-3.5 w-28"/>
                                    <Skeleton
                                        className={cn(
                                            "w-full rounded-[var(--radius-md)]",
                                            index === 2 ? "h-24" : "h-10",
                                        )}
                                    />
                                </div>
                            ))}

                            <div className="flex items-center gap-4 pt-1">
                                <Skeleton className="h-28 w-28 shrink-0 rounded-[var(--radius-2xl)]"/>
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-8 w-32 rounded-[var(--radius-md)]"/>
                                    <Skeleton className="h-3 w-64 max-w-full"/>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex justify-end">
                        <Skeleton className="h-10 w-40 rounded-[var(--radius-md)]"/>
                    </div>
                </div>

                <Card className="h-fit">
                    <CardContent className="space-y-5">
                        <Skeleton className="h-3.5 w-24"/>
                        <div className="space-y-4 rounded-[var(--radius-lg)] border border-border-subtle p-5">
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-5 w-44"/>
                                    <Skeleton className="h-3.5 w-32"/>
                                </div>
                                <Skeleton className="h-16 w-16 shrink-0 rounded-[var(--radius-xl)]"/>
                            </div>
                            <div className="space-y-2">
                                <Skeleton className="h-3 w-full"/>
                                <Skeleton className="h-3 w-5/6"/>
                            </div>
                            <Skeleton className="h-7 w-24 rounded-[var(--radius-md)]"/>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export function AdminSettingsSkeleton() {
    return (
        <div aria-busy="true" aria-label="Loading profile settings">
            <AdminHeaderSkeleton/>

            <div className="space-y-6">
                <Card>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-4 w-36"/>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {Array.from({length: 4}).map((_, index) => (
                                <div key={index} className="space-y-2">
                                    <Skeleton className="h-3.5 w-28"/>
                                    <Skeleton className="h-10 w-full rounded-[var(--radius-md)]"/>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <Skeleton className="h-4 w-28"/>
                            <Skeleton className="h-8 w-28 rounded-[var(--radius-md)]"/>
                        </div>
                        <div className="space-y-3">
                            {Array.from({length: 3}).map((_, index) => (
                                <Skeleton
                                    key={index}
                                    className="h-16 w-full rounded-[var(--radius-lg)]"
                                />
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end">
                    <Skeleton className="h-10 w-36 rounded-[var(--radius-md)]"/>
                </div>
            </div>
        </div>
    );
}

export function AdminMessagesSkeleton() {
    return (
        <div aria-busy="true" aria-label="Loading messages">
            <AdminHeaderSkeleton/>

            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <Skeleton className="h-8 w-16 rounded-[var(--radius-md)]"/>
                    <Skeleton className="h-8 w-20 rounded-[var(--radius-md)]"/>
                    <Skeleton className="h-8 w-16 rounded-[var(--radius-md)]"/>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
                    <div className="space-y-2.5">
                        {Array.from({length: 5}).map((_, index) => (
                            <Card key={index}>
                                <CardContent className="space-y-2 p-4">
                                    <div className="flex items-center justify-between gap-2">
                                        <Skeleton className="h-4 w-32"/>
                                        <Skeleton className="h-3 w-14"/>
                                    </div>
                                    <Skeleton className="h-3 w-44"/>
                                    <Skeleton className="h-3 w-full"/>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <Card className="min-h-[22rem]">
                        <CardContent className="space-y-5 p-6">
                            <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
                                <div className="space-y-2">
                                    <Skeleton className="h-5 w-44"/>
                                    <Skeleton className="h-3.5 w-56"/>
                                </div>
                                <div className="flex gap-2">
                                    <Skeleton className="h-8 w-24 rounded-[var(--radius-md)]"/>
                                    <Skeleton className="h-8 w-8 rounded-[var(--radius-md)]"/>
                                </div>
                            </div>
                            <div className="space-y-2.5">
                                <Skeleton className="h-3.5 w-full"/>
                                <Skeleton className="h-3.5 w-11/12"/>
                                <Skeleton className="h-3.5 w-4/5"/>
                                <Skeleton className="h-3.5 w-3/5"/>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export function AdminTabSkeleton({href}: { href: string }) {
    if (href === "/admin") {
        return <AdminOverviewSkeleton/>;
    }
    if (href.startsWith("/admin/messages")) {
        return <AdminMessagesSkeleton/>;
    }
    if (href.startsWith("/admin/settings")) {
        return <AdminSettingsSkeleton/>;
    }
    if (href.startsWith("/admin/hero")) {
        return <AdminHeroSkeleton/>;
    }
    if (href.startsWith("/admin/experience")) {
        return <AdminListSkeleton avatarShape="rounded"/>;
    }
    if (href.startsWith("/admin/education")) {
        return <AdminListSkeleton avatarShape="circle"/>;
    }
    if (href.startsWith("/admin/projects")) {
        return <AdminCardGridSkeleton aspectClassName="aspect-[2/1]"/>;
    }
    if (href.startsWith("/admin/photography")) {
        return <AdminCardGridSkeleton aspectClassName="aspect-[4/3]"/>;
    }
    if (href.startsWith("/admin/achievements")) {
        return <AdminListSkeleton avatarShape="year" showMediaStrip/>;
    }
    return <AdminOverviewSkeleton/>;
}
