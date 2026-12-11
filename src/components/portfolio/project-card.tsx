import {ArrowUpRightIcon} from "@phosphor-icons/react/ssr";
import {Card} from "@/components/ui/card";
import {ExternalLinkButton} from "@/components/ui/button";
import {ShimmerImage} from "@/components/ui/shimmer-image";
import type {Project} from "@/types/portfolio";

interface ProjectCardProps {
    project: Project;
}

export function ProjectCard({project}: ProjectCardProps) {
    return (
        <Card
            interactive
            className="flex h-full flex-col overflow-hidden"
        >
            {/* Cover image or dot-grid placeholder */}
            <div
                className="relative aspect-[2/1] w-full overflow-hidden border-b border-border-subtle bg-surface-elevated">
                {project.coverImageUrl ? (
                    <ShimmerImage
                        src={project.coverImageUrl}
                        alt={project.coverImageAlt || `${project.name} cover preview`}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-300 hover:scale-[1.02]"
                    />
                ) : (
                    <div
                        aria-hidden="true"
                        className="h-full w-full bg-dot-grid bg-surface-elevated"
                    />
                )}
            </div>

            {/* Card body */}
            <div className="flex flex-1 flex-col p-4 sm:p-5">
                <h3 className="text-sm font-bold text-ink-primary sm:text-[0.9375rem]">
                    {project.name}
                </h3>

                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
                    {project.shortDescription}
                </p>

                {project.technologies.length > 0 && (
                    <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">
                        {project.technologies.join(" · ")}
                    </p>
                )}

                {(project.githubUrl || project.liveUrl) && (
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                        {project.githubUrl && (
                            <ExternalLinkButton
                                href={project.githubUrl}
                                variant="outline"
                                size="xs"
                            >
                                <span>GitHub</span>
                                <ArrowUpRightIcon size={12} weight="bold" aria-hidden="true"/>
                            </ExternalLinkButton>
                        )}

                        {project.liveUrl && (
                            <ExternalLinkButton
                                href={project.liveUrl}
                                variant="outline"
                                size="xs"
                            >
                                <span>Live site</span>
                                <ArrowUpRightIcon size={12} weight="bold" aria-hidden="true"/>
                            </ExternalLinkButton>
                        )}
                    </div>
                )}
            </div>
        </Card>
    );
}
