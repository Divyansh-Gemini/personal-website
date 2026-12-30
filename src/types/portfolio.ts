export type SectionKey =
    | "hero"
    | "experience"
    | "education"
    | "projects"
    | "photography"
    | "achievements"
    | "contact";

export type SocialPlatform =
    | "github"
    | "linkedin"
    | "x"
    | "stackoverflow"
    | "medium"
    | "other";

export interface SiteSection {
    key: SectionKey;
    title: string;
    isVisible: boolean;
}

export interface SocialLink {
    id: string;
    platform: SocialPlatform;
    label: string;
    url: string;
    sortOrder: number;
}

export interface SiteSettings {
    name: string;
    professionalTitle: string;
    email: string;
    profileImageUrl: string | null;
    profileImageAlt: string;
    resumeUrl: string | null;
    socialLinks: SocialLink[];
    copyrightText: string;
    siteDescription: string;
}

export interface HeroContent {
    headline: string;
    professionalTitle: string;
    description: string;
    profileImageUrl: string | null;
    profileImageAlt: string;
    resumeUrl: string | null;
}

export interface ExperienceEntry {
    id: string;
    companyName: string;
    companyLogoUrl: string | null;
    role: string;
    startDate: string; // ISO YYYY-MM or YYYY-MM-DD
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
    isVisible: boolean;
}

export interface ExperienceCompanyGroup {
    groupKey: string;
    companyName: string;
    companyLogoUrl: string | null;
    roles: ExperienceEntry[];
}

export interface EducationEntry {
    id: string;
    institutionName: string;
    institutionLogoUrl: string | null;
    degree: string;
    field: string | null;
    startDate: string; // ISO YYYY-MM or YYYY-MM-DD
    endDate: string | null;
    cgpa: string | null;
    description: string | null;
    isVisible: boolean;
}

export interface Project {
    id: string;
    name: string;
    slug: string;
    shortDescription: string;
    coverImageUrl: string | null;
    coverImageAlt: string | null;
    technologies: string[];
    githubUrl: string | null;
    liveUrl: string | null;
    isVisible: boolean;
    isFeatured: boolean;
    sortOrder: number;
}

export type CaptureDatePrecision = "year" | "month" | "day";

export interface Photo {
    id: string;
    title: string;
    imageUrl: string;
    thumbnailUrl: string | null;
    width: number;
    height: number;
    description: string | null;
    location: string | null;
    captureDate: string | null; // "YYYY", "YYYY-MM", or "YYYY-MM-DD"
    captureTime: string | null; // "HH:MM:SS" (EXIF wall-clock time, used for sorting only)
    camera: string | null;
    lens: string | null;
    focalLength: string | null;
    aperture: string | null;
    shutterSpeed: string | null;
    iso: string | null;
    isVisible: boolean;
    isFeatured: boolean;
    likesCount: number;
}

export interface AchievementMedia {
    id: string;
    achievementId: string;
    imageUrl: string;
    altText: string;
    caption: string | null;
    sortOrder: number;
}

export interface Achievement {
    id: string;
    date: string; // ISO YYYY-MM-DD
    year: number;
    title: string;
    organization: string;
    organizationLogoUrl: string | null;
    description: string | null;
    isVisible: boolean;
    media: AchievementMedia[];
}

export interface ContactSectionContent {
    heading: string;
    description: string;
    formHeading: string;
}

export interface ContactFormPayload {
    name: string;
    email: string;
    message: string;
}

export interface ContactValidationErrors {
    name?: string;
    email?: string;
    message?: string;
}

export interface ContactMessage {
    id: string;
    name: string;
    email: string;
    message: string;
    isRead: boolean;
    createdAt: string; // ISO timestamp
}

export interface AdminOverviewStats {
    visibleSectionsCount: number;
    totalSectionsCount: number;
    experiencesCount: number;
    educationCount: number;
    projectsCount: number;
    featuredProjectsCount: number;
    photosCount: number;
    featuredPhotosCount: number;
    achievementsCount: number;
    unreadMessagesCount: number;
    totalMessagesCount: number;
}

export interface PortfolioHomepageData {
    settings: SiteSettings;
    sections: Record<SectionKey, SiteSection>;
    hero: HeroContent;
    experiences: ExperienceEntry[];
    education: EducationEntry[];
    featuredProjects: Project[];
    hasUnfeaturedProjects: boolean;
    photos: Photo[];
    achievements: Achievement[];
    contact: ContactSectionContent;
}
