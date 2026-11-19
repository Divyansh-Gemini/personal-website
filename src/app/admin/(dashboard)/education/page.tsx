import type {Metadata} from "next";
import {EducationManager} from "@/components/admin/education-manager";
import {getAdminEducation} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Education",
};

export default async function AdminEducationPage() {
    const education = await getAdminEducation();
    return <EducationManager initialEducation={education}/>;
}
