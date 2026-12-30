import "server-only";

import {cache} from "react";
import {
    SECTION_ORDER,
    mapAchievement,
    mapContactMessage,
    mapEducation,
    mapExperience,
    mapHeroContent,
    mapPhoto,
    mapProject,
    mapSiteSection,
    mapSiteSettings,
} from "@/lib/data/mappers";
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
import {isSupabaseConfigured} from "@/lib/supabase/config";
import {createServerSupabaseClient} from "@/lib/supabase/server";
import type {TableRow} from "@/lib/supabase/types";
import type {
    Achievement,
    AdminOverviewStats,
    ContactMessage,
    EducationEntry,
    ExperienceEntry,
    HeroContent,
    Photo,
    Project,
    SiteSection,
    SiteSettings,
} from "@/types/portfolio";

function compareIsoDateDesc(a: string, b: string): number {
    return b.localeCompare(a);
}

const getAdminClient = cache(async () => {
    if (!isSupabaseConfigured()) {
        return null;
    }
    return createServerSupabaseClient();
});

const getRawAdminSiteSettingsRow = cache(
    async (): Promise<TableRow<"site_settings"> | null> => {
        const supabase = await getAdminClient();
        if (!supabase) return null;

        const {data, error} = await supabase
            .from("site_settings")
            .select("*")
            .eq("id", true)
            .maybeSingle();

        if (error) {
            console.error("[admin] Failed to fetch site_settings:", error.message);
            return null;
        }

        return data;
    },
);

/**
 * Server-side data-access layer for the Admin Dashboard.
 * Reads via the authenticated admin SSR Supabase client so hidden, non-featured,
 * and private contact records are accessible strictly under admin RLS policies.
 */

export const getAdminSiteSettings = cache(async (): Promise<SiteSettings> => {
    const supabase = await getAdminClient();
    if (!supabase) {
        return {
            ...PREVIEW_SITE_SETTINGS,
            socialLinks: [...PREVIEW_SITE_SETTINGS.socialLinks].sort(
                (a, b) => a.sortOrder - b.sortOrder,
            ),
        };
    }

    const [settingsRow, socialRes] = await Promise.all([
        getRawAdminSiteSettingsRow(),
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

export const getAdminSections = cache(async (): Promise<SiteSection[]> => {
    const supabase = await getAdminClient();
    if (!supabase) {
        return SECTION_ORDER.map((key) => ({...PREVIEW_SECTIONS[key]}));
    }

    const {data, error} = await supabase
        .from("site_sections")
        .select("*")
        .order("display_order", {ascending: true});

    if (error || !data || data.length === 0) {
        return SECTION_ORDER.map((key) => ({...PREVIEW_SECTIONS[key]}));
    }

    return data.map(mapSiteSection);
});

export const getAdminHero = cache(async (): Promise<HeroContent> => {
    const settingsRow = await getRawAdminSiteSettingsRow();
    if (!settingsRow) {
        return {...PREVIEW_HERO};
    }
    return mapHeroContent(settingsRow);
});

export const getAdminExperiences = cache(
    async (): Promise<ExperienceEntry[]> => {
        const supabase = await getAdminClient();
        if (!supabase) {
            return [...PREVIEW_EXPERIENCES].sort((a, b) =>
                compareIsoDateDesc(a.startDate, b.startDate),
            );
        }

        const {data, error} = await supabase
            .from("experiences")
            .select("*")
            .order("start_date", {ascending: false});

        if (error) {
            console.error("[admin] Failed to fetch experiences:", error.message);
            return [];
        }

        return (data ?? []).map(mapExperience);
    },
);

export const getAdminEducation = cache(async (): Promise<EducationEntry[]> => {
    const supabase = await getAdminClient();
    if (!supabase) {
        return [...PREVIEW_EDUCATION].sort((a, b) =>
            compareIsoDateDesc(a.startDate, b.startDate),
        );
    }

    const {data, error} = await supabase
        .from("education")
        .select("*")
        .order("start_date", {ascending: false});

    if (error) {
        console.error("[admin] Failed to fetch education:", error.message);
        return [];
    }

    return (data ?? []).map(mapEducation);
});

export const getAdminProjects = cache(async (): Promise<Project[]> => {
    const supabase = await getAdminClient();
    if (!supabase) {
        return [...PREVIEW_PROJECTS].sort((a, b) => a.sortOrder - b.sortOrder);
    }

    const {data, error} = await supabase
        .from("projects")
        .select("*")
        .order("sort_order", {ascending: true})
        .order("created_at", {ascending: false});

    if (error) {
        console.error("[admin] Failed to fetch projects:", error.message);
        return [];
    }

    return (data ?? []).map(mapProject);
});

export const getAdminPhotos = cache(async (): Promise<Photo[]> => {
    const supabase = await getAdminClient();
    if (!supabase) {
        return [...PREVIEW_PHOTOS];
    }

    let {data, error} = await supabase
        .from("photos")
        .select("*")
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
            .order("capture_date", {ascending: false, nullsFirst: false})
            .order("created_at", {ascending: false}));
    }

    if (error) {
        console.error("[admin] Failed to fetch photos:", error.message);
        return [];
    }

    return (data ?? []).map(mapPhoto);
});

export const getAdminAchievements = cache(
    async (): Promise<Achievement[]> => {
        const supabase = await getAdminClient();
        if (!supabase) {
            return [...PREVIEW_ACHIEVEMENTS]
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
                .order("achievement_date", {ascending: false}),
            supabase
                .from("achievement_media")
                .select("*")
                .order("sort_order", {ascending: true}),
        ]);

        if (achievementsRes.error) {
            console.error(
                "[admin] Failed to fetch achievements:",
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

export const getAdminContactMessages = cache(
    async (): Promise<ContactMessage[]> => {
        const supabase = await getAdminClient();
        if (!supabase) {
            return [...PREVIEW_CONTACT_MESSAGES].sort((a, b) =>
                compareIsoDateDesc(a.createdAt, b.createdAt),
            );
        }

        const {data, error} = await supabase
            .from("contact_messages")
            .select("*")
            .order("created_at", {ascending: false});

        if (error) {
            console.error("[admin] Failed to fetch contact_messages:", error.message);
            return [];
        }

        return (data ?? []).map(mapContactMessage);
    },
);

export const getAdminUnreadMessagesCount = cache(async (): Promise<number> => {
    const supabase = await getAdminClient();
    if (!supabase) {
        return PREVIEW_CONTACT_MESSAGES.filter((message) => !message.isRead).length;
    }

    const {count, error} = await supabase
        .from("contact_messages")
        .select("*", {count: "exact", head: true})
        .eq("is_read", false);

    if (error) {
        console.error("[admin] Failed to count unread messages:", error.message);
        return 0;
    }

    return count ?? 0;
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
