import "server-only";
import {cache} from "react";
import {
    PREVIEW_ACHIEVEMENTS,
    PREVIEW_CONTACT_MESSAGES,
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
    AdminOverviewStats,
    ContactMessage,
    EducationEntry,
    ExperienceEntry,
    HeroContent,
    Photo,
    Project,
    SectionKey,
    SiteSection,
    SiteSettings,
} from "@/types/portfolio";

const SECTION_DISPLAY_ORDER: SectionKey[] = [
    "hero",
    "experience",
    "education",
    "projects",
    "photography",
    "achievements",
    "contact",
];

function compareIsoDateDesc(a: string, b: string): number {
    return b.localeCompare(a);
}

/**
 * Server-side data-access layer for the Admin Dashboard.
 * Unlike public queries, admin fetchers include hidden and non-featured records
 * so the administrator can manage all content.
 */

export const getAdminSiteSettings = cache(async (): Promise<SiteSettings> => {
    return {
        ...PREVIEW_SITE_SETTINGS,
        socialLinks: [...PREVIEW_SITE_SETTINGS.socialLinks].sort(
            (a, b) => a.sortOrder - b.sortOrder,
        ),
    };
});

export const getAdminSections = cache(async (): Promise<SiteSection[]> => {
    return SECTION_DISPLAY_ORDER.map((key) => ({...PREVIEW_SECTIONS[key]}));
});

export const getAdminHero = cache(async (): Promise<HeroContent> => {
    return {...PREVIEW_HERO};
});

export const getAdminExperiences = cache(
    async (): Promise<ExperienceEntry[]> => {
        return [...PREVIEW_EXPERIENCES].sort((a, b) =>
            compareIsoDateDesc(a.startDate, b.startDate),
        );
    },
);

export const getAdminEducation = cache(
    async (): Promise<EducationEntry[]> => {
        return [...PREVIEW_EDUCATION].sort((a, b) =>
            compareIsoDateDesc(a.startDate, b.startDate),
        );
    },
);

export const getAdminProjects = cache(async (): Promise<Project[]> => {
    return [...PREVIEW_PROJECTS];
});

export const getAdminPhotos = cache(async (): Promise<Photo[]> => {
    return [...PREVIEW_PHOTOS];
});

export const getAdminAchievements = cache(
    async (): Promise<Achievement[]> => {
        return [...PREVIEW_ACHIEVEMENTS]
            .sort((a, b) => compareIsoDateDesc(a.date, b.date))
            .map((achievement) => ({
                ...achievement,
                media: [...achievement.media].sort((a, b) => a.sortOrder - b.sortOrder),
            }));
    },
);

export const getAdminContactMessages = cache(
    async (): Promise<ContactMessage[]> => {
        return [...PREVIEW_CONTACT_MESSAGES].sort((a, b) =>
            compareIsoDateDesc(a.createdAt, b.createdAt),
        );
    },
);

export const getAdminUnreadMessagesCount = cache(async (): Promise<number> => {
    const messages = await getAdminContactMessages();
    return messages.filter((message) => !message.isRead).length;
});

export const getAdminOverviewStats = cache(
    async (): Promise<AdminOverviewStats> => {
        const [
            sections,
            experiences,
            education,
            projects,
            photos,
            achievements,
            messages,
        ] = await Promise.all([
            getAdminSections(),
            getAdminExperiences(),
            getAdminEducation(),
            getAdminProjects(),
            getAdminPhotos(),
            getAdminAchievements(),
            getAdminContactMessages(),
        ]);

        return {
            visibleSectionsCount: sections.filter((section) => section.isVisible)
                .length,
            totalSectionsCount: sections.length,
            experiencesCount: experiences.length,
            educationCount: education.length,
            projectsCount: projects.length,
            featuredProjectsCount: projects.filter(
                (project) => project.isVisible && project.isFeatured,
            ).length,
            photosCount: photos.length,
            featuredPhotosCount: photos.filter(
                (photo) => photo.isVisible && photo.isFeatured,
            ).length,
            achievementsCount: achievements.length,
            unreadMessagesCount: messages.filter((message) => !message.isRead).length,
            totalMessagesCount: messages.length,
        };
    },
);
