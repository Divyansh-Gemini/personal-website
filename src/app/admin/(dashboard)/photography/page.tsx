import type {Metadata} from "next";
import {PhotographyManager} from "@/components/admin/photography-manager";
import {getAdminPhotos} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Photography",
};

export default async function AdminPhotographyPage() {
    const photos = await getAdminPhotos();
    return <PhotographyManager initialPhotos={photos}/>;
}
