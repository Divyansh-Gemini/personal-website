import type {ReactNode} from "react";
import {AdminShell} from "@/components/admin/admin-shell";
import {
    getAdminSiteSettings,
    getAdminUnreadMessagesCount,
} from "@/lib/data/admin";

export default async function AdminDashboardLayout({children}: {
    children: ReactNode;
}) {
    const [settings, unreadMessagesCount] = await Promise.all([
        getAdminSiteSettings(),
        getAdminUnreadMessagesCount(),
    ]);

    return (
        <AdminShell
            siteName={settings.name}
            unreadMessagesCount={unreadMessagesCount}
        >
            {children}
        </AdminShell>
    );
}
