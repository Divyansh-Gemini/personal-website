import "server-only";
import {cache} from "react";
import {
    PREVIEW_ACHIEVEMENTS,
    PREVIEW_CONTACT,
    PREVIEW_EDUCATION,
    PREVIEW_EXPERIENCES,
    PREVIEW_HERO,
    PREVIEW_PHOTOS,
    PREVIEW_PROJECTS,
    PREVIEW_SECTIONS,
    PREVIEW_SITE_SETTINGS,
} from "@/lib/data/preview-data";
import type {
    Achievement,
    EducationEntry,
    ExperienceEntry,
    Photo,
    PortfolioHomepageData,
    Project,
    SectionKey,
    SiteSection,
    SiteSettings,
} from "@/types/portfolio";

function compareIsoDateDesc(a: string, b: string): number {
    return b.localeCompare(a);
}

/**
 * Dedicated server-side portfolio data-access layer.
 * Enforces visibility rules, featured filtering, and chronological ordering rules
 * defined in docs/portfolio.md. Ready to swap preview data for Supabase queries
 * without modifying any UI components.
 */

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
    return {
        ...PREVIEW_SITE_SETTINGS,
        socialLinks: [...PREVIEW_SITE_SETTINGS.socialLinks].sort(
            (a, b) => a.sortOrder - b.sortOrder,
        ),
    };
});

export const getSiteSections = cache(
    async (): Promise<Record<SectionKey, SiteSection>> => {
        return {...PREVIEW_SECTIONS};
    },
);

export const getVisibleExperiences = cache(
    async (): Promise<ExperienceEntry[]> => {
        return PREVIEW_EXPERIENCES.filter((item) => item.isVisible).sort((a, b) =>
            compareIsoDateDesc(a.startDate, b.startDate),
        );
    },
);

export const getVisibleEducation = cache(
    async (): Promise<EducationEntry[]> => {
        return PREVIEW_EDUCATION.filter((item) => item.isVisible).sort((a, b) =>
            compareIsoDateDesc(a.startDate, b.startDate),
        );
    },
);

export const getVisibleProjects = cache(async (): Promise<Project[]> => {
    return PREVIEW_PROJECTS.filter((project) => project.isVisible);
});

export const getFeaturedProjects = cache(async (): Promise<Project[]> => {
    const visible = await getVisibleProjects();
    return visible.filter((project) => project.isFeatured);
});

export const getVisiblePhotos = cache(async (): Promise<Photo[]> => {
    return PREVIEW_PHOTOS.filter((photo) => photo.isVisible);
});

export const getFeaturedPhotos = cache(async (): Promise<Photo[]> => {
    const visible = await getVisiblePhotos();
    return visible.filter((photo) => photo.isFeatured);
});

export const getVisiblePhotoById = cache(
    async (id: string): Promise<Photo | null> => {
        const sections = await getSiteSections();
        if (!sections.photography.isVisible) {
            return null;
        }

        const photo = PREVIEW_PHOTOS.find(
            (item) => item.id === id && item.isVisible,
        );
        return photo ?? null;
    },
);

export const getVisibleAchievements = cache(
    async (): Promise<Achievement[]> => {
        return PREVIEW_ACHIEVEMENTS.filter((item) => item.isVisible)
            .sort((a, b) => compareIsoDateDesc(a.date, b.date))
            .map((achievement) => ({
                ...achievement,
                media: [...achievement.media].sort((a, b) => a.sortOrder - b.sortOrder),
            }));
    },
);

export const getHomepageData = cache(
    async (): Promise<PortfolioHomepageData> => {
        const [
            settings,
            sections,
            experiences,
            education,
            featuredProjects,
            featuredPhotos,
            achievements,
        ] = await Promise.all([
            getSiteSettings(),
            getSiteSections(),
            getVisibleExperiences(),
            getVisibleEducation(),
            getFeaturedProjects(),
            getFeaturedPhotos(),
            getVisibleAchievements(),
        ]);

        return {
            settings,
            sections,
            hero: PREVIEW_HERO,
            experiences,
            education,
            featuredProjects,
            featuredPhotos,
            achievements,
            contact: PREVIEW_CONTACT,
        };
    },
);
