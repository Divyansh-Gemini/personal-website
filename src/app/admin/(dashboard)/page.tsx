import type {Metadata} from "next";
import {ArrowSquareOutIcon} from "@phosphor-icons/react/ssr";
import {AdminPageHeader} from "@/components/admin/admin-page-header";
import {OverviewDashboard} from "@/components/admin/overview-dashboard";
import {ExternalLinkButton} from "@/components/ui";
import {
    getAdminContactMessages,
    getAdminOverviewStats,
    getAdminSections,
} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Overview",
};

export default async function AdminOverviewPage() {
    const [stats, sections, messages] = await Promise.all([
        getAdminOverviewStats(),
        getAdminSections(),
        getAdminContactMessages(),
    ]);

    return (
        <div>
            <AdminPageHeader
                title="Portfolio Overview"
                actions={
                    <ExternalLinkButton href="/" variant="outline" size="sm">
                        <span>View public site</span>
                        <ArrowSquareOutIcon size={14} aria-hidden="true"/>
                    </ExternalLinkButton>
                }
            />

            <OverviewDashboard
                stats={stats}
                initialSections={sections}
                recentMessages={messages.slice(0, 3)}
            />
        </div>
    );
}
