import type {
    ExperienceCompanyGroup,
    ExperienceEntry,
    Photo,
} from "@/types/portfolio";

const SHORT_MONTH_NAMES = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
] as const;

/**
 * Formats an ISO date string (YYYY-MM or YYYY-MM-DD) as "Mon YYYY" (e.g., "Oct 2025").
 * Uses explicit UTC parsing to stay deterministic across SSR and client hydration.
 */
export function formatMonthYear(isoDate: string): string {
    const parts = isoDate.split("-");
    const year = Number(parts[0]);
    const monthIndex = parts.length >= 2 ? Number(parts[1]) - 1 : -1;

    if (!Number.isFinite(year)) {
        return isoDate;
    }

    if (monthIndex >= 0 && monthIndex < SHORT_MONTH_NAMES.length) {
        return `${SHORT_MONTH_NAMES[monthIndex]} ${year}`;
    }

    return String(year);
}

/**
 * Extracts the 4-digit year from an ISO date string deterministically.
 */
export function formatYear(isoDate: string): string {
    const year = isoDate.slice(0, 4);
    return /^\d{4}$/.test(year) ? year : isoDate;
}

/**
 * Formats a full or partial capture date deterministically:
 * - "YYYY-MM-DD" -> "14 Nov 2024"
 * - "YYYY-MM"    -> "Nov 2024"
 * - "YYYY"       -> "2024"
 */
export function formatCaptureDate(isoDate: string): string {
    const trimmed = isoDate.trim();
    if (/^\d{4}$/.test(trimmed)) {
        return trimmed;
    }

    const parts = trimmed.split("-");
    const year = Number(parts[0]);
    const monthIndex = parts.length >= 2 ? Number(parts[1]) - 1 : -1;
    const day = parts.length >= 3 ? Number(parts[2]) : NaN;

    if (!Number.isFinite(year)) {
        return isoDate;
    }

    if (
        monthIndex >= 0 &&
        monthIndex < SHORT_MONTH_NAMES.length &&
        Number.isFinite(day)
    ) {
        return `${day} ${SHORT_MONTH_NAMES[monthIndex]} ${year}`;
    }

    return formatMonthYear(trimmed);
}

export type PhotoDateSortOrder = "desc" | "asc" | "most_liked";
export type PhotoFrameOrientation = "portrait" | "square" | "landscape";

/**
 * Classifies a photograph's display frame as 3:4 portrait, 1:1 square, or 4:3 landscape.
 * Uses a ±10% tolerance around 1:1 so true square photos with minor crop/resize rounding
 * still render cleanly in 1:1 without affecting 4:5 portrait (0.8) or 5:4 landscape (1.25).
 */
export function getPhotoFrameOrientation(
    photo: Pick<Photo, "width" | "height">,
): PhotoFrameOrientation {
    if (!photo.width || !photo.height || photo.width <= 0 || photo.height <= 0) {
        return "landscape";
    }
    const ratio = photo.width / photo.height;
    if (ratio < 0.9) return "portrait";
    if (ratio > 1.1) return "landscape";
    return "square";
}

function normalizeCaptureDateSortKey(captureDate: string | null): string | null {
    const trimmed = captureDate?.trim();
    if (!trimmed) return null;
    if (/^\d{4}$/.test(trimmed)) return `${trimmed}-01-01`;
    if (/^\d{4}-\d{2}$/.test(trimmed)) return `${trimmed}-01`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    return null;
}

function normalizeCaptureTimeSortKey(
    captureTime: string | null | undefined,
): string | null {
    const trimmed = captureTime?.trim();
    if (!trimmed) return null;
    const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(trimmed);
    if (!match) return null;
    return `${match[1]}:${match[2]}:${match[3] ?? "00"}`;
}

function comparePhotosByCaptureDate(
    a: Photo,
    b: Photo,
    direction: "asc" | "desc",
): number {
    const keyA = normalizeCaptureDateSortKey(a.captureDate);
    const keyB = normalizeCaptureDateSortKey(b.captureDate);

    if (keyA === null && keyB === null) return 0;
    if (keyA === null) return 1;
    if (keyB === null) return -1;

    const cmp =
        direction === "asc"
            ? keyA.localeCompare(keyB)
            : keyB.localeCompare(keyA);
    if (cmp !== 0) return cmp;

    // If normalized dates match (e.g. "2024-01-01" vs "2024"), keep exact/more specific dates first in desc.
    const lenA = a.captureDate?.trim().length ?? 0;
    const lenB = b.captureDate?.trim().length ?? 0;
    if (lenA !== lenB) {
        return direction === "asc" ? lenA - lenB : lenB - lenA;
    }

    // For same-day photographs with EXIF capture time, break ties chronologically by HH:MM:SS.
    const timeA = normalizeCaptureTimeSortKey(a.captureTime);
    const timeB = normalizeCaptureTimeSortKey(b.captureTime);
    if (timeA === null && timeB === null) return 0;
    if (timeA === null) return 1;
    if (timeB === null) return -1;

    return direction === "asc"
        ? timeA.localeCompare(timeB)
        : timeB.localeCompare(timeA);
}

/**
 * Sorts photographs by capture date ("desc" = latest first, "asc" = oldest first)
 * or by like count ("most_liked" = highest likes first, breaking ties by latest date).
 * Undated photographs are always placed at the end when comparing dates.
 */
export function sortPhotosByCaptureDate(
    photos: Photo[],
    order: PhotoDateSortOrder = "desc",
): Photo[] {
    return [...photos].sort((a, b) => {
        if (order === "most_liked") {
            const likesDiff = (b.likesCount ?? 0) - (a.likesCount ?? 0);
            if (likesDiff !== 0) return likesDiff;
            return comparePhotosByCaptureDate(a, b, "desc");
        }
        return comparePhotosByCaptureDate(a, b, order);
    });
}

/**
 * Groups consecutive chronological experience entries that share the same company.
 * Input must already be sorted by startDate DESC; relative chronological order is strictly preserved.
 */
export function groupConsecutiveExperiences(
    entries: ExperienceEntry[],
): ExperienceCompanyGroup[] {
    const groups: ExperienceCompanyGroup[] = [];

    for (const entry of entries) {
        const normalizedCompany = entry.companyName.trim().toLowerCase();
        const previousGroup = groups[groups.length - 1];

        if (
            previousGroup &&
            previousGroup.companyName.trim().toLowerCase() === normalizedCompany
        ) {
            previousGroup.roles.push(entry);
            if (!previousGroup.companyLogoUrl && entry.companyLogoUrl) {
                previousGroup.companyLogoUrl = entry.companyLogoUrl;
            }
        } else {
            groups.push({
                groupKey: `${normalizedCompany}-${entry.id}`,
                companyName: entry.companyName,
                companyLogoUrl: entry.companyLogoUrl,
                roles: [entry],
            });
        }
    }

    return groups;
}

/**
 * Generates up to two uppercase initials for logo/avatar fallbacks.
 */
export function getInitials(label: string): string {
    const words = label
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (words.length === 0) return "?";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}
