import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {ArrowLeftIcon, FolderSimpleIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {EmptyState} from "@/components/ui/empty-state";
import {ProjectCard} from "@/components/portfolio/project-card";
import {
    getSiteSections,
    getSiteSettings,
    getVisibleProjects,
} from "@/lib/data/portfolio";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
    const settings = await getSiteSettings();
    return {
        title: "Projects",
        description: `Explore software projects built by ${settings.name}.`,
        alternates: {
            canonical: "/projects",
        },
    };
}

export default async function ProjectsPage() {
    const [sections, projects] = await Promise.all([
        getSiteSections(),
        getVisibleProjects(),
    ]);

    if (!sections.projects.isVisible) {
        notFound();
    }

    return (
        <section className="py-10 sm:py-16">
            <Container>
                <div className="mb-8">
                    <Link
                        href="/"
                        className="group inline-flex items-center gap-2 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
                    >
                        <ArrowLeftIcon
                            size={14}
                            weight="bold"
                            aria-hidden="true"
                            className="transition-transform duration-150 group-hover:-translate-x-0.5"
                        />
                        <span>Back to home</span>
                    </Link>
                </div>

                <header className="mb-10 space-y-2">
                    <h1 className="text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
                        {`#${sections.projects.title.replace(/^#/, "")}`}
                    </h1>
                    <p className="max-w-xl text-xs leading-relaxed text-ink-secondary sm:text-sm">
                        Selected applications, utilities, and experiments.
                    </p>
                </header>

                {projects.length === 0 ? (
                    <EmptyState
                        icon={<FolderSimpleIcon size={20}/>}
                        title="No projects published yet"
                        description="Visible projects will appear here once published."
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
