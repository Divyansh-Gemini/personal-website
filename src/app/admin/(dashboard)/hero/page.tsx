import type {Metadata} from "next";
import {AdminPageHeader} from "@/components/admin/admin-page-header";
import {HeroManager} from "@/components/admin/hero-manager";
import {getAdminHero} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Hero",
};

export default async function AdminHeroPage() {
    const hero = await getAdminHero();

    return (
        <div>
            <AdminPageHeader title="Hero Section"/>
            <HeroManager initialHero={hero}/>
        </div>
    );
}
