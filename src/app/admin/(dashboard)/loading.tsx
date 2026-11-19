import {Skeleton} from "@/components/ui/skeleton";

export default function AdminDashboardLoading() {
    return (
        <div className="space-y-6">
            <div className="space-y-2 border-b border-border-subtle pb-5">
                <Skeleton className="h-7 w-48"/>
                <Skeleton className="h-4 w-96 max-w-full"/>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({length: 4}).map((_, index) => (
                    <Skeleton
                        key={index}
                        className="h-28 w-full rounded-[var(--radius-xl)]"
                    />
                ))}
            </div>

            <Skeleton className="h-64 w-full rounded-[var(--radius-xl)]"/>
        </div>
    );
}
