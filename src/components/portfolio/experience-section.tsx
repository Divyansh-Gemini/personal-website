import {ArrowRightIcon, BriefcaseIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {SectionHeading} from "@/components/ui/section-heading";
import {LogoAvatar} from "@/components/ui/logo-avatar";
import {EmptyState} from "@/components/ui/empty-state";
import {
    formatMonthYear,
    groupConsecutiveExperiences,
} from "@/lib/formatters";
import type {ExperienceEntry} from "@/types/portfolio";

interface ExperienceSectionProps {
    title: string;
    experiences: ExperienceEntry[];
}

export function ExperienceSection({
                                      title,
                                      experiences,
                                  }: ExperienceSectionProps) {
    const companyGroups = groupConsecutiveExperiences(experiences);

    return (
        <section
            id="experience"
            aria-labelledby="experience-heading"
            className="py-12 sm:py-16"
        >
            <Container>
                <SectionHeading id="experience-heading" title={title}/>

                {companyGroups.length === 0 ? (
                    <EmptyState
                        icon={<BriefcaseIcon size={20}/>}
                        title="No experience entries published yet"
                        description="Experience items enabled in the portfolio will appear here chronologically."
                    />
                ) : (
                    <div className="space-y-10">
                        {companyGroups.map((group) => {
                            const hasMultipleRoles = group.roles.length > 1;

                            return (
                                <div
                                    key={group.groupKey}
                                    className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8"
                                >
                                    {/* Company Identity */}
                                    <div
                                        className="flex items-center gap-3 sm:w-24 sm:shrink-0 sm:flex-col sm:items-center sm:gap-2 sm:text-center">
                                        <LogoAvatar
                                            src={group.companyLogoUrl}
                                            alt={`${group.companyName} logo`}
                                            fallbackLabel={group.companyName}
                                            size="lg"
                                            shape="rounded"
                                        />
                                        <span className="text-xs font-semibold text-ink-primary">
                      {group.companyName}
                    </span>
                                    </div>

                                    {/* Chronological Role Timeline */}
                                    <ol className="flex-1 space-y-5">
                                        {group.roles.map((role, index) => {
                                            const isLast = index === group.roles.length - 1;
                                            const startLabel = formatMonthYear(role.startDate);
                                            const endLabel =
                                                role.isCurrent || !role.endDate
                                                    ? "Present"
                                                    : formatMonthYear(role.endDate);

                                            return (
                                                <li
                                                    key={role.id}
                                                    className="relative flex gap-4 sm:gap-5"
                                                >
                                                    {/* Timeline node + vertical connector */}
                                                    <div
                                                        aria-hidden="true"
                                                        className="relative flex w-3 shrink-0 flex-col items-center pt-1.5"
                                                    >
                                                        <span className="h-2 w-2 rounded-full bg-ink-primary"/>
                                                        {hasMultipleRoles && !isLast && (
                                                            <span className="mt-1.5 w-px flex-1 bg-border-default"/>
                                                        )}
                                                    </div>

                                                    {/* Role details */}
                                                    <div
                                                        className="flex min-w-0 flex-1 flex-col justify-between gap-1 pb-1 sm:flex-row sm:items-baseline sm:gap-6">
                                                        <div className="min-w-0">
                                                            <h3 className="text-sm font-medium text-ink-primary sm:text-[0.9375rem]">
                                                                {role.role}
                                                            </h3>
                                                            {role.description && (
                                                                <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-ink-muted">
                                                                    {role.description}
                                                                </p>
                                                            )}
                                                        </div>

                                                        <p className="inline-flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-ink-secondary sm:text-sm">
                                                            <span>{startLabel}</span>
                                                            <ArrowRightIcon
                                                                size={12}
                                                                weight="bold"
                                                                aria-hidden="true"
                                                                className="text-ink-muted"
                                                            />
                                                            <span
                                                                className={
                                                                    role.isCurrent
                                                                        ? "font-medium text-ink-primary"
                                                                        : undefined
                                                                }
                                                            >
                                {endLabel}
                              </span>
                                                        </p>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                </div>
                            );
                        })}
                    </div>
                )}
            </Container>
        </section>
    );
}
