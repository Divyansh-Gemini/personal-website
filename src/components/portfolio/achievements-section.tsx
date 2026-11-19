import {TrophyIcon} from "@phosphor-icons/react/ssr";
import {Container} from "@/components/ui/container";
import {SectionHeading} from "@/components/ui/section-heading";
import {LogoAvatar} from "@/components/ui/logo-avatar";
import {EmptyState} from "@/components/ui/empty-state";
import {AchievementMediaStrip} from "@/components/portfolio/achievement-media-strip";
import type {Achievement} from "@/types/portfolio";

interface AchievementsSectionProps {
    title: string;
    achievements: Achievement[];
}

export function AchievementsSection({title, achievements}: AchievementsSectionProps) {
    return (
        <section
            id="achievements"
            aria-labelledby="achievements-heading"
            className="py-12 sm:py-16"
        >
            <Container>
                <SectionHeading id="achievements-heading" title={title}/>

                {achievements.length === 0 ? (
                    <EmptyState
                        icon={<TrophyIcon size={20}/>}
                        title="No achievements published yet"
                        description="Visible achievements and their image galleries will appear here chronologically."
                    />
                ) : (
                    <ol className="space-y-8">
                        {achievements.map((achievement) => (
                            <li
                                key={achievement.id}
                                className="grid grid-cols-1 gap-2 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:gap-6"
                            >
                                <div className="text-xs font-medium tabular-nums text-ink-muted sm:pt-0.5 sm:text-sm">
                                    {achievement.year}
                                </div>

                                <div className="min-w-0">
                                    <h3 className="text-sm font-bold text-ink-primary sm:text-[0.9375rem]">
                                        {achievement.title}
                                    </h3>

                                    <div
                                        className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                                        <LogoAvatar
                                            src={achievement.organizationLogoUrl}
                                            alt={`${achievement.organization} logo`}
                                            fallbackLabel={achievement.organization}
                                            size="xs"
                                            shape="rounded"
                                        />
                                        <span className="font-medium text-ink-secondary">
                                          {achievement.organization}
                                        </span>
                                        {achievement.description && (
                                            <>
                                                <span aria-hidden="true" className="text-ink-muted">
                                                  ·
                                                </span>
                                                <span className="text-ink-muted">
                                                  {achievement.description}
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    <AchievementMediaStrip
                                        achievementTitle={achievement.title}
                                        media={achievement.media}
                                    />
                                </div>
                            </li>
                        ))}
                    </ol>
                )}
            </Container>
        </section>
    );
}
