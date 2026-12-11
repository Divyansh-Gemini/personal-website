import {Container} from "@/components/ui/container";
import {SectionHeading} from "@/components/ui/section-heading";
import {ProjectCard} from "@/components/portfolio/project-card";
import type {Project} from "@/types/portfolio";

interface ProjectsSectionProps {
    title: string;
    projects: Project[];
    showViewAll?: boolean;
}

export function ProjectsSection({
                                    title,
                                    projects,
                                    showViewAll = false,
                                }: ProjectsSectionProps) {
    if (projects.length === 0) {
        return null;
    }

    return (
        <section
            id="projects"
            aria-labelledby="projects-heading"
            className="py-12 sm:py-16"
        >
            <Container>
                <SectionHeading
                    id="projects-heading"
                    title={title}
                    actionHref={showViewAll ? "/projects" : undefined}
                    actionLabel={showViewAll ? "View all" : undefined}
                />

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {projects.map((project) => (
                        <ProjectCard key={project.id} project={project}/>
                    ))}
                </div>
            </Container>
        </section>
    );
}
