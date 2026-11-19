import type {ExperienceCompanyGroup, ExperienceEntry} from "@/types/portfolio";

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
 * Formats a full capture date deterministically as "DD Mon YYYY" (e.g., "14 Nov 2024").
 */
export function formatCaptureDate(isoDate: string): string {
    const parts = isoDate.split("-");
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

    return formatMonthYear(isoDate);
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
