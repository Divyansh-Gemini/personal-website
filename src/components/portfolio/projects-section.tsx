import {FolderSimpleIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {SectionHeading} from "@/components/ui/section-heading";
import {EmptyState} from "@/components/ui/empty-state";
import {ProjectCard} from "@/components/portfolio/project-card";
import type {Project} from "@/types/portfolio";

interface ProjectsSectionProps {
    title: string;
    projects: Project[];
}

export function ProjectsSection({title, projects}: ProjectsSectionProps) {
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
                    actionHref="/projects"
                    actionLabel="View all"
                />

                {projects.length === 0 ? (
                    <EmptyState
                        icon={<FolderSimpleIcon size={20}/>}
                        title="No featured projects yet"
                        description="Projects marked as visible and featured will appear here."
                    />
                ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {projects.map((project) => (
                            <ProjectCard key={project.id} project={project}/>
                        ))}
                    </div>
                )}
            </Container>
        </section>
    );
}
