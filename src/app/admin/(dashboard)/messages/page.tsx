import type {Metadata} from "next";
import {AdminPageHeader} from "@/components/admin/admin-page-header";
import {MessagesManager} from "@/components/admin/messages-manager";
import {getAdminContactMessages} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Contact Messages",
};

export default async function AdminMessagesPage() {
    const messages = await getAdminContactMessages();

    return (
        <div>
            <AdminPageHeader
                title="Contact Messages"
            />
            <MessagesManager initialMessages={messages}/>
        </div>
    );
}
