import type {Metadata} from "next";
import {ExperienceManager} from "@/components/admin/experience-manager";
import {getAdminExperiences} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Experience",
};

export default async function AdminExperiencePage() {
    const experiences = await getAdminExperiences();
    return <ExperienceManager initialExperiences={experiences}/>;
}
