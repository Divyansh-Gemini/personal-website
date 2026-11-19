import type {Metadata} from "next";
import {AdminPageHeader} from "@/components/admin/admin-page-header";
import {SettingsManager} from "@/components/admin/settings-manager";
import {getAdminSiteSettings} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Profile & Links",
};

export default async function AdminSettingsPage() {
    const settings = await getAdminSiteSettings();

    return (
        <div>
            <AdminPageHeader title="Profile & Links"/>
            <SettingsManager initialSettings={settings}/>
        </div>
    );
}
