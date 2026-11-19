import type {Metadata} from "next";
import {AchievementsManager} from "@/components/admin/achievements-manager";
import {getAdminAchievements} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Achievements",
};

export default async function AdminAchievementsPage() {
    const achievements = await getAdminAchievements();
    return <AchievementsManager initialAchievements={achievements}/>;
}
