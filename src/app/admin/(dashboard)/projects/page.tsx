import type {Metadata} from "next";
import {ProjectsManager} from "@/components/admin/projects-manager";
import {getAdminProjects} from "@/lib/data/admin";

export const metadata: Metadata = {
    title: "Projects",
};

export default async function AdminProjectsPage() {
    const projects = await getAdminProjects();
    return <ProjectsManager initialProjects={projects}/>;
}
