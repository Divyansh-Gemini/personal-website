import type {TableRow} from "@/lib/supabase/types";
import type {
    Achievement,
    AchievementMedia,
    ContactMessage,
    ContactSectionContent,
    EducationEntry,
    ExperienceEntry,
    HeroContent,
    Photo,
    Project,
    SectionKey,
    SiteSection,
    SiteSettings,
    SocialLink,
} from "@/types/portfolio";

export const SECTION_ORDER: SectionKey[] = [
    "hero",
    "experience",
    "education",
    "projects",
    "photography",
    "achievements",
    "contact",
];

export function mapSiteSection(row: TableRow<"site_sections">): SiteSection {
    return {
        key: row.key,
        title: row.title,
        isVisible: row.is_visible,
    };
}

export function mapSiteSectionsRecord(
    rows: TableRow<"site_sections">[],
): Record<SectionKey, SiteSection> {
    const byKey = new Map(rows.map((row) => [row.key, mapSiteSection(row)]));
    const record = {} as Record<SectionKey, SiteSection>;

    for (const key of SECTION_ORDER) {
        record[key] = byKey.get(key) ?? {
            key,
            title: key,
            isVisible: true,
        };
    }

    return record;
}

export function mapSocialLink(row: TableRow<"social_links">): SocialLink {
    return {
        id: row.id,
        platform: row.platform,
        label: row.label,
        url: row.url,
        sortOrder: row.sort_order,
    };
}

export function mapSiteSettings(
    row: TableRow<"site_settings">,
    socialLinks: TableRow<"social_links">[],
): SiteSettings {
    return {
        name: row.name,
        professionalTitle: row.professional_title,
        email: row.email,
        profileImageUrl: row.profile_image_url,
        profileImageAlt: row.profile_image_alt,
        resumeUrl: row.resume_url,
        copyrightText: row.copyright_text,
        siteDescription: row.site_description,
        socialLinks: socialLinks
            .map(mapSocialLink)
            .sort((a, b) => a.sortOrder - b.sortOrder),
    };
}

export function mapHeroContent(row: TableRow<"site_settings">): HeroContent {
    return {
        headline: row.hero_headline,
        professionalTitle: row.hero_professional_title,
        description: row.hero_description,
        profileImageUrl: row.profile_image_url,
        profileImageAlt: row.profile_image_alt,
        resumeUrl: row.hero_resume_url ?? row.resume_url,
    };
}

export function mapContactSectionContent(
    row: TableRow<"site_settings">,
): ContactSectionContent {
    return {
        heading: row.contact_heading,
        description: row.contact_description,
        formHeading: row.contact_form_heading,
    };
}

export function mapExperience(row: TableRow<"experiences">): ExperienceEntry {
    return {
        id: row.id,
        companyName: row.company_name,
        companyLogoUrl: row.company_logo_url,
        role: row.role,
        startDate: row.start_date,
        endDate: row.end_date,
        isCurrent: row.is_current,
        description: row.description,
        isVisible: row.is_visible,
    };
}

export function mapEducation(row: TableRow<"education">): EducationEntry {
    return {
        id: row.id,
        institutionName: row.institution_name,
        institutionLogoUrl: row.institution_logo_url,
        degree: row.degree,
        field: row.field,
        startDate: row.start_date,
        endDate: row.end_date,
        cgpa: row.cgpa,
        description: row.description,
        isVisible: row.is_visible,
    };
}

export function mapProject(row: TableRow<"projects">): Project {
    return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        shortDescription: row.short_description,
        coverImageUrl: row.cover_image_url,
        coverImageAlt: row.cover_image_alt,
        technologies: row.technologies ?? [],
        githubUrl: row.github_url,
        liveUrl: row.live_url,
        isVisible: row.is_visible,
        isFeatured: row.is_featured,
        sortOrder: row.sort_order ?? 1,
    };
}

function formatStoredCaptureDate(
    dateValue: string | null,
    precision: TableRow<"photos">["capture_date_precision"],
): string | null {
    if (!dateValue) return null;
    if (precision === "year") return dateValue.slice(0, 4);
    if (precision === "month") return dateValue.slice(0, 7);
    return dateValue.slice(0, 10);
}

function formatStoredCaptureTime(
    timeValue: string | null,
    precision: TableRow<"photos">["capture_date_precision"],
): string | null {
    if (!timeValue || precision !== "day") return null;
    const match = /^(\d{2}):(\d{2})(?::(\d{2}))?/.exec(timeValue.trim());
    if (!match) return null;
    return `${match[1]}:${match[2]}:${match[3] ?? "00"}`;
}

export function mapPhoto(row: TableRow<"photos">): Photo {
    return {
        id: row.id,
        title: row.title,
        imageUrl: row.image_url,
        thumbnailUrl: row.thumbnail_url ?? row.image_url,
        width: row.width,
        height: row.height,
        description: row.description,
        location: row.location,
        captureDate: formatStoredCaptureDate(
            row.capture_date,
            row.capture_date_precision,
        ),
        captureTime: formatStoredCaptureTime(
            row.capture_time,
            row.capture_date_precision,
        ),
        camera: row.camera,
        lens: row.lens,
        focalLength: row.focal_length,
        aperture: row.aperture,
        shutterSpeed: row.shutter_speed,
        iso: row.iso,
        isVisible: row.is_visible,
        isFeatured: row.is_featured,
        likesCount: row.likes_count ?? 0,
    };
}

export function mapAchievementMedia(
    row: TableRow<"achievement_media">,
): AchievementMedia {
    return {
        id: row.id,
        achievementId: row.achievement_id,
        imageUrl: row.image_url,
        altText: row.alt_text,
        caption: row.caption,
        sortOrder: row.sort_order,
    };
}

export function mapAchievement(
    row: TableRow<"achievements">,
    mediaRows: TableRow<"achievement_media">[],
): Achievement {
    return {
        id: row.id,
        date: row.achievement_date,
        year: row.year,
        title: row.title,
        organization: row.organization,
        organizationLogoUrl: row.organization_logo_url,
        description: row.description,
        isVisible: row.is_visible,
        media: mediaRows
            .map(mapAchievementMedia)
            .sort((a, b) => a.sortOrder - b.sortOrder),
    };
}

export function mapContactMessage(
    row: TableRow<"contact_messages">,
): ContactMessage {
    return {
        id: row.id,
        name: row.name,
        email: row.email,
        message: row.message,
        isRead: row.is_read,
        createdAt: row.created_at,
    };
}
