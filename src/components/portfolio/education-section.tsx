import {ArrowRightIcon, GraduationCapIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {SectionHeading} from "@/components/ui/section-heading";
import {LogoAvatar} from "@/components/ui/logo-avatar";
import {EmptyState} from "@/components/ui/empty-state";
import {formatYear} from "@/lib/formatters";
import type {EducationEntry} from "@/types/portfolio";

interface EducationSectionProps {
    title: string;
    education: EducationEntry[];
}

export function EducationSection({title, education}: EducationSectionProps) {
    return (
        <section
            id="education"
            aria-labelledby="education-heading"
            className="py-12 sm:py-16"
        >
            <Container>
                <SectionHeading id="education-heading" title={title}/>

                {education.length === 0 ? (
                    <EmptyState
                        icon={<GraduationCapIcon size={20}/>}
                        title="No education entries published yet"
                        description="Education entries enabled in the portfolio will appear here chronologically."
                    />
                ) : (
                    <ol className="space-y-8">
                        {education.map((entry) => {
                            const startYear = formatYear(entry.startDate);
                            const endYear = entry.endDate
                                ? formatYear(entry.endDate)
                                : "Present";

                            return (
                                <li
                                    key={entry.id}
                                    className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                                >
                                    <div className="flex min-w-0 items-start gap-4 sm:gap-5">
                                        <LogoAvatar
                                            src={entry.institutionLogoUrl}
                                            alt={`${entry.institutionName} logo`}
                                            fallbackLabel={entry.institutionName}
                                            size="md"
                                            shape="circle"
                                            className="mt-0.5"
                                        />

                                        <div className="min-w-0 space-y-1">
                                            <h3 className="text-sm font-semibold text-ink-primary sm:text-[0.9375rem]">
                                                {entry.degree}
                                                {entry.field ? (
                                                    <span className="font-normal text-ink-secondary">
                            {` · ${entry.field}`}
                          </span>
                                                ) : null}
                                            </h3>

                                            <p className="text-xs text-ink-secondary sm:text-sm">
                                                {entry.institutionName}
                                            </p>

                                            {entry.cgpa && (
                                                <p className="text-xs font-medium text-ink-muted">
                                                    CGPA: {entry.cgpa}
                                                </p>
                                            )}

                                            {entry.description && (
                                                <p className="pt-1 max-w-2xl text-xs leading-relaxed text-ink-muted">
                                                    {entry.description}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <p className="inline-flex shrink-0 items-center gap-1.5 pl-16 text-xs tabular-nums text-ink-secondary sm:pl-0 sm:pt-0.5 sm:text-sm">
                                        <span>{startYear}</span>
                                        <ArrowRightIcon
                                            size={12}
                                            weight="bold"
                                            aria-hidden="true"
                                            className="text-ink-muted"
                                        />
                                        <span>{endYear}</span>
                                    </p>
                                </li>
                            );
                        })}
                    </ol>
                )}
            </Container>
        </section>
    );
}
