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

    const showExperience =
        sections.experience.isVisible && data.experiences.length > 0;
    const showEducation =
        sections.education.isVisible && data.education.length > 0;
    const showProjects =
        sections.projects.isVisible && data.featuredProjects.length > 0;
    const showPhotography =
        sections.photography.isVisible && data.featuredPhotos.length > 0;
    const showAchievements =
        sections.achievements.isVisible && data.achievements.length > 0;
    const showContact = sections.contact.isVisible;

    const renderedPostHero: Record<Exclude<SectionKey, "hero">, boolean> = {
        experience: showExperience,
        education: showEducation,
        projects: showProjects,
        photography: showPhotography,
        achievements: showAchievements,
        contact: showContact,
    };

    const firstEnabledPostHeroSection =
        POST_HERO_SECTION_ORDER.find((key) => renderedPostHero[key]) ?? null;

    return (
        <>
            {sections.hero.isVisible && (
                <HeroSection
                    hero={data.hero}
                    nextSectionId={firstEnabledPostHeroSection}
                />
            )}

            {showExperience && (
                <ExperienceSection
                    title={sections.experience.title}
                    experiences={data.experiences}
                />
            )}

            {showEducation && (
                <EducationSection
                    title={sections.education.title}
                    education={data.education}
                />
            )}

            {showProjects && (
                <ProjectsSection
                    title={sections.projects.title}
                    projects={data.featuredProjects}
                    showViewAll={data.hasUnfeaturedProjects}
                />
            )}

            {showPhotography && (
                <PhotographySection
                    title={sections.photography.title}
                    photos={data.featuredPhotos}
                />
            )}

            {showAchievements && (
                <AchievementsSection
                    title={sections.achievements.title}
                    achievements={data.achievements}
                />
            )}

            {showContact && (
                <ContactSection
                    title={sections.contact.title}
                    contact={data.contact}
                />
            )}
        </>
    );
}
