export type MediaCategory =
    | "profile"
    | "company-logos"
    | "education-logos"
    | "organization-logos"
    | "projects"
    | "photography"
    | "achievements";

export const MEDIA_CATEGORY_FOLDERS: Record<MediaCategory, string> = {
    profile: "profile",
    "company-logos": "logos/companies",
    "education-logos": "logos/education",
    "organization-logos": "logos/organizations",
    projects: "projects",
    photography: "photography",
    achievements: "achievements",
};

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
]);

export const SVG_MIME_TYPE = "image/svg+xml" as const;

export const SVG_ALLOWED_MEDIA_CATEGORIES = new Set<MediaCategory>([
    "company-logos",
    "education-logos",
    "organization-logos",
]);

export const MAX_MEDIA_FILE_BYTES = 10 * 1024 * 1024; // 10 MiB max stored asset size in portfolio-media
export const MAX_RASTER_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MiB max raw raster input before optimization
export const DIRECT_UPLOAD_MAX_BYTES = 3.5 * 1024 * 1024; // 3.5 MiB safe threshold below Vercel's 4.5 MB body limit

const RASTER_MIME_TO_EXTENSION: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
};

export function getRasterExtensionForMimeType(
    mimeType: string,
): string | null {
    return RASTER_MIME_TO_EXTENSION[mimeType.toLowerCase()] ?? null;
}

export function isValidMediaCategory(value: string): value is MediaCategory {
    return value in MEDIA_CATEGORY_FOLDERS;
}

export function allowsSvgForCategory(category?: MediaCategory): boolean {
    return Boolean(category && SVG_ALLOWED_MEDIA_CATEGORIES.has(category));
}

export function getAllowedMimeTypesForCategory(
    category?: MediaCategory,
): Set<string> {
    if (allowsSvgForCategory(category)) {
        return new Set([...ALLOWED_IMAGE_MIME_TYPES, SVG_MIME_TYPE]);
    }
    return ALLOWED_IMAGE_MIME_TYPES;
}
