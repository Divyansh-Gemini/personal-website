import {HeroSection} from "@/components/portfolio/hero-section";
import {ExperienceSection} from "@/components/portfolio/experience-section";
import {EducationSection} from "@/components/portfolio/education-section";
import {ProjectsSection} from "@/components/portfolio/projects-section";
import {PhotographySection} from "@/components/portfolio/photography-section";
import {AchievementsSection} from "@/components/portfolio/achievements-section";
import {ContactSection} from "@/components/portfolio/contact-section";
import {getHomepageData} from "@/lib/data/portfolio";
import type {SectionKey} from "@/types/portfolio";

export const revalidate = 60;

const POST_HERO_SECTION_ORDER: Exclude<SectionKey, "hero">[] = [
    "experience",
    "education",
    "projects",
    "photography",
    "achievements",
    "contact",
];

export default async function HomePage() {
    const data = await getHomepageData();
    const {sections} = data;

    const firstEnabledPostHeroSection =
        POST_HERO_SECTION_ORDER.find((key) => sections[key]?.isVisible) ?? null;

    return (
        <>
            {sections.hero.isVisible && (
                <HeroSection
                    hero={data.hero}
                    nextSectionId={firstEnabledPostHeroSection}
                />
            )}

            {sections.experience.isVisible && (
                <ExperienceSection
                    title={sections.experience.title}
                    experiences={data.experiences}
                />
            )}

            {sections.education.isVisible && (
                <EducationSection
                    title={sections.education.title}
                    education={data.education}
                />
            )}

            {sections.projects.isVisible && (
                <ProjectsSection
                    title={sections.projects.title}
                    projects={data.featuredProjects}
                />
            )}

            {sections.photography.isVisible && (
                <PhotographySection
                    title={sections.photography.title}
                    photos={data.featuredPhotos}
                />
            )}

            {sections.achievements.isVisible && (
                <AchievementsSection
                    title={sections.achievements.title}
                    achievements={data.achievements}
                />
            )}

            {sections.contact.isVisible && (
                <ContactSection
                    title={sections.contact.title}
                    contact={data.contact}
                />
            )}
        </>
    );
}
