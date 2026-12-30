import "server-only";

import {cache} from "react";
import {
    mapAchievement,
    mapContactSectionContent,
    mapEducation,
    mapExperience,
    mapHeroContent,
    mapPhoto,
    mapProject,
    mapSiteSectionsRecord,
    mapSiteSettings,
} from "@/lib/data/mappers";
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
import {createPublicSupabaseClient} from "@/lib/supabase/server";
import type {TableRow} from "@/lib/supabase/types";
import type {
    Achievement,
    ContactSectionContent,
    EducationEntry,
    ExperienceEntry,
    HeroContent,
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

const getRawSiteSettingsRow = cache(
    async (): Promise<TableRow<"site_settings"> | null> => {
        const supabase = createPublicSupabaseClient();
        if (!supabase) return null;

        const {data, error} = await supabase
            .from("site_settings")
            .select("*")
            .eq("id", true)
            .maybeSingle();

        if (error) {
            console.error("[portfolio] Failed to fetch site_settings:", error.message);
            return null;
        }

        return data;
    },
);

/**
 * Dedicated server-side portfolio data-access layer.
 * Uses Supabase when configured and enforces visibility, featured filtering,
 * and chronological ordering rules defined in docs/portfolio.md.
 */

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) {
        return {
            ...PREVIEW_SITE_SETTINGS,
            socialLinks: [...PREVIEW_SITE_SETTINGS.socialLinks].sort(
                (a, b) => a.sortOrder - b.sortOrder,
            ),
        };
    }

    const [settingsRow, socialRes] = await Promise.all([
        getRawSiteSettingsRow(),
        supabase
            .from("social_links")
            .select("*")
            .order("sort_order", {ascending: true}),
    ]);

    if (!settingsRow) {
        return {
            ...PREVIEW_SITE_SETTINGS,
            socialLinks: (socialRes.data ?? []).map((row) => ({
                id: row.id,
                platform: row.platform,
                label: row.label,
                url: row.url,
                sortOrder: row.sort_order,
            })),
        };
    }

    return mapSiteSettings(settingsRow, socialRes.data ?? []);
});

export const getSiteSections = cache(
    async (): Promise<Record<SectionKey, SiteSection>> => {
        const supabase = createPublicSupabaseClient();
        if (!supabase) {
            return {...PREVIEW_SECTIONS};
        }

        const {data, error} = await supabase
            .from("site_sections")
            .select("*")
            .order("display_order", {ascending: true});

        if (error || !data || data.length === 0) {
            if (error) {
                console.error("[portfolio] Failed to fetch site_sections:", error.message);
            }
            return {...PREVIEW_SECTIONS};
        }

        return mapSiteSectionsRecord(data);
    },
);

export const getHeroContent = cache(async (): Promise<HeroContent> => {
    const row = await getRawSiteSettingsRow();
    if (!row) {
        return {...PREVIEW_HERO};
    }
    return mapHeroContent(row);
});

export const getContactSectionContent = cache(
    async (): Promise<ContactSectionContent> => {
        const row = await getRawSiteSettingsRow();
        if (!row) {
            return {...PREVIEW_CONTACT};
        }
        return mapContactSectionContent(row);
    },
);

export const getVisibleExperiences = cache(
    async (): Promise<ExperienceEntry[]> => {
        const supabase = createPublicSupabaseClient();
        if (!supabase) {
            return PREVIEW_EXPERIENCES.filter((item) => item.isVisible).sort((a, b) =>
                compareIsoDateDesc(a.startDate, b.startDate),
            );
        }

        const {data, error} = await supabase
            .from("experiences")
            .select("*")
            .eq("is_visible", true)
            .order("start_date", {ascending: false});

        if (error) {
            console.error("[portfolio] Failed to fetch experiences:", error.message);
            return [];
        }

        return (data ?? []).map(mapExperience);
    },
);

export const getVisibleEducation = cache(
    async (): Promise<EducationEntry[]> => {
        const supabase = createPublicSupabaseClient();
        if (!supabase) {
            return PREVIEW_EDUCATION.filter((item) => item.isVisible).sort((a, b) =>
                compareIsoDateDesc(a.startDate, b.startDate),
            );
        }

        const {data, error} = await supabase
            .from("education")
            .select("*")
            .eq("is_visible", true)
            .order("start_date", {ascending: false});

        if (error) {
            console.error("[portfolio] Failed to fetch education:", error.message);
            return [];
        }

        return (data ?? []).map(mapEducation);
    },
);

export const getVisibleProjects = cache(async (): Promise<Project[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) {
        return PREVIEW_PROJECTS.filter((project) => project.isVisible).sort(
            (a, b) => a.sortOrder - b.sortOrder,
        );
    }

    const {data, error} = await supabase
        .from("projects")
        .select("*")
        .eq("is_visible", true)
        .order("sort_order", {ascending: true})
        .order("created_at", {ascending: false});

    if (error) {
        console.error("[portfolio] Failed to fetch projects:", error.message);
        return [];
    }

    return (data ?? []).map(mapProject);
});

export const getFeaturedProjects = cache(async (): Promise<Project[]> => {
    const visible = await getVisibleProjects();
    return visible.filter((project) => project.isFeatured);
});

export const getVisiblePhotos = cache(async (): Promise<Photo[]> => {
    const supabase = createPublicSupabaseClient();
    if (!supabase) {
        return PREVIEW_PHOTOS.filter((photo) => photo.isVisible);
    }

    let {data, error} = await supabase
        .from("photos")
        .select("*")
        .eq("is_visible", true)
        .order("is_featured", {ascending: false})
        .order("capture_date", {ascending: false, nullsFirst: false})
        .order("capture_time", {ascending: false, nullsFirst: false})
        .order("created_at", {ascending: false});

    // Zero-downtime fallback if code deploys before migration 007_add_photo_capture_time.sql runs.
    if (
        error &&
        error.code === "42703" &&
        error.message.includes("capture_time")
    ) {
        ({data, error} = await supabase
            .from("photos")
            .select("*")
            .eq("is_visible", true)
            .order("is_featured", {ascending: false})
            .order("capture_date", {ascending: false, nullsFirst: false})
            .order("created_at", {ascending: false}));
    }

    if (error) {
        console.error("[portfolio] Failed to fetch photos:", error.message);
        return [];
    }

    return (data ?? []).map(mapPhoto);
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

        const supabase = createPublicSupabaseClient();
        if (!supabase) {
            const photo = PREVIEW_PHOTOS.find(
                (item) => item.id === id && item.isVisible,
            );
            return photo ?? null;
        }

        const {data, error} = await supabase
            .from("photos")
            .select("*")
            .eq("id", id)
            .eq("is_visible", true)
            .maybeSingle();

        if (error || !data) {
            return null;
        }

        return mapPhoto(data);
    },
);

export const getVisibleAchievements = cache(
    async (): Promise<Achievement[]> => {
        const supabase = createPublicSupabaseClient();
        if (!supabase) {
            return PREVIEW_ACHIEVEMENTS.filter((item) => item.isVisible)
                .sort((a, b) => compareIsoDateDesc(a.date, b.date))
                .map((achievement) => ({
                    ...achievement,
                    media: [...achievement.media].sort((a, b) => a.sortOrder - b.sortOrder),
                }));
        }

        const [achievementsRes, mediaRes] = await Promise.all([
            supabase
                .from("achievements")
                .select("*")
                .eq("is_visible", true)
                .order("achievement_date", {ascending: false}),
            supabase
                .from("achievement_media")
                .select("*")
                .order("sort_order", {ascending: true}),
        ]);

        if (achievementsRes.error) {
            console.error(
                "[portfolio] Failed to fetch achievements:",
                achievementsRes.error.message,
            );
            return [];
        }

        const mediaByAchievement = new Map<
            string,
            TableRow<"achievement_media">[]
        >();
        for (const mediaRow of mediaRes.data ?? []) {
            const bucket = mediaByAchievement.get(mediaRow.achievement_id) ?? [];
            bucket.push(mediaRow);
            mediaByAchievement.set(mediaRow.achievement_id, bucket);
        }

        return (achievementsRes.data ?? []).map((row) =>
            mapAchievement(row, mediaByAchievement.get(row.id) ?? []),
        );
    },
);

export const getHomepageData = cache(
    async (): Promise<PortfolioHomepageData> => {
        const [
            settings,
            sections,
            hero,
            experiences,
            education,
            visibleProjects,
            visiblePhotos,
            achievements,
            contact,
        ] = await Promise.all([
            getSiteSettings(),
            getSiteSections(),
            getHeroContent(),
            getVisibleExperiences(),
            getVisibleEducation(),
            getVisibleProjects(),
            getVisiblePhotos(),
            getVisibleAchievements(),
            getContactSectionContent(),
        ]);

        const featuredProjects = visibleProjects.filter(
            (project) => project.isFeatured,
        );
        const hasUnfeaturedProjects = visibleProjects.some(
            (project) => !project.isFeatured,
        );

        return {
            settings,
            sections,
            hero,
            experiences,
            education,
            featuredProjects,
            hasUnfeaturedProjects,
            photos: visiblePhotos,
            achievements,
            contact,
        };
    },
);

/**
 * Returns section visibility reflecting both admin toggles and whether each
 * homepage section actually has content to display, preventing dead nav anchors.
 */
export const getPublicNavigationSections = cache(
    async (): Promise<Record<SectionKey, SiteSection>> => {
        const data = await getHomepageData();
        const {sections} = data;

        return {
            hero: sections.hero,
            experience: {
                ...sections.experience,
                isVisible: sections.experience.isVisible && data.experiences.length > 0,
            },
            education: {
                ...sections.education,
                isVisible: sections.education.isVisible && data.education.length > 0,
            },
            projects: {
                ...sections.projects,
                isVisible:
                    sections.projects.isVisible && data.featuredProjects.length > 0,
            },
            photography: {
                ...sections.photography,
                isVisible:
                    sections.photography.isVisible && data.photos.length > 0,
            },
            achievements: {
                ...sections.achievements,
                isVisible:
                    sections.achievements.isVisible && data.achievements.length > 0,
            },
            contact: sections.contact,
        };
    },
);
