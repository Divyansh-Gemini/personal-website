"use server";

import {
    isUuid,
    isValidHttpUrl,
    normalizeIsoDate,
    normalizeOptionalText,
    parsePartialIsoDate,
    revalidatePortfolio,
    withAdminAction,
    type ActionResult,
} from "@/lib/actions/helpers";
import {
    mapAchievement,
    mapAchievementMedia,
    mapEducation,
    mapExperience,
    mapHeroContent,
    mapPhoto,
    mapProject,
    mapSiteSettings,
} from "@/lib/data/mappers";
import {
    deleteStorageObjects,
    extractStoragePathFromUrl,
} from "@/lib/media/storage";
import type {
    Achievement,
    AchievementMedia,
    EducationEntry,
    ExperienceEntry,
    HeroContent,
    Photo,
    Project,
    SectionKey,
    SiteSettings,
    SocialLink,
} from "@/types/portfolio";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function slugify(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

/* ============================================================================
   1. Sections Visibility
   ============================================================================ */

export async function toggleSectionVisibilityAction(
    key: SectionKey,
    isVisible: boolean,
): Promise<ActionResult<{ key: SectionKey; isVisible: boolean }>> {
    return withAdminAction(async (supabase) => {
        const {error} = await supabase
            .from("site_sections")
            .update({is_visible: isVisible})
            .eq("key", key);

        if (error) {
            return {ok: false, error: "Failed to update section visibility."};
        }

        revalidatePortfolio(["sections"]);
        return {ok: true, data: {key, isVisible}};
    });
}

/* ============================================================================
   2. Profile & Links (Site Settings + Social Links)
   ============================================================================ */

export interface SaveSiteSettingsInput {
    name: string;
    professionalTitle: string;
    email: string;
    copyrightText: string;
    siteDescription: string;
    socialLinks: SocialLink[];
}

export async function saveSiteSettingsAction(
    input: SaveSiteSettingsInput,
): Promise<ActionResult<SiteSettings>> {
    const name = input.name.trim();
    const professionalTitle = input.professionalTitle.trim();
    const email = input.email.trim();
    const copyrightText = input.copyrightText.trim();
    const siteDescription = input.siteDescription.trim();

    const fieldErrors: Record<string, string> = {};
    if (!name) fieldErrors.name = "Name is required.";
    if (!professionalTitle) {
        fieldErrors.professionalTitle = "Professional title is required.";
    }
    if (!email || !EMAIL_PATTERN.test(email)) {
        fieldErrors.email = "Enter a valid contact email address.";
    }
    if (!copyrightText) fieldErrors.copyrightText = "Copyright text is required.";

    for (const link of input.socialLinks) {
        if (!link.label.trim()) {
            fieldErrors[`social:${link.id}`] = "Label is required.";
        } else if (!isValidHttpUrl(link.url)) {
            fieldErrors[`social:${link.id}`] =
                "Enter a valid URL starting with https://";
        }
    }

    if (Object.keys(fieldErrors).length > 0) {
        return {
            ok: false,
            error: "Please fix the highlighted fields.",
            fieldErrors,
        };
    }

    return withAdminAction(async (supabase) => {
        const {data: settingsRow, error: settingsError} = await supabase
            .from("site_settings")
            .update({
                name,
                professional_title: professionalTitle,
                email,
                copyright_text: copyrightText,
                site_description: siteDescription,
            })
            .eq("id", true)
            .select("*")
            .single();

        if (settingsError || !settingsRow) {
            return {ok: false, error: "Failed to save profile settings."};
        }

        // Reconcile social links cleanly: delete removed rows, update existing, insert new.
        const {data: existingLinks} = await supabase
            .from("social_links")
            .select("id");
        const existingIds = new Set((existingLinks ?? []).map((row) => row.id));
        const keptIds = new Set(
            input.socialLinks
                .map((link) => link.id)
                .filter((id) => isUuid(id) && existingIds.has(id)),
        );

        const idsToDelete = [...existingIds].filter((id) => !keptIds.has(id));
        if (idsToDelete.length > 0) {
            const {error: deleteError} = await supabase
                .from("social_links")
                .delete()
                .in("id", idsToDelete);
            if (deleteError) {
                return {ok: false, error: "Failed to remove deleted social links."};
            }
        }

        for (let idx = 0; idx < input.socialLinks.length; idx++) {
            const link = input.socialLinks[idx];
            const payload = {
                platform: link.platform,
                label: link.label.trim(),
                url: link.url.trim(),
                sort_order: idx + 1,
            };

            if (isUuid(link.id) && existingIds.has(link.id)) {
                const {error: updateError} = await supabase
                    .from("social_links")
                    .update(payload)
                    .eq("id", link.id);
                if (updateError) {
                    return {ok: false, error: "Failed to update social links."};
                }
            } else {
                const {error: insertError} = await supabase
                    .from("social_links")
                    .insert(payload);
                if (insertError) {
                    return {ok: false, error: "Failed to add social link."};
                }
            }
        }

        const {data: finalLinks} = await supabase
            .from("social_links")
            .select("*")
            .order("sort_order", {ascending: true});

        revalidatePortfolio(["settings"]);
        return {
            ok: true,
            data: mapSiteSettings(settingsRow, finalLinks ?? []),
        };
    });
}

/* ============================================================================
   3. Hero Content
   ============================================================================ */

export interface SaveHeroInput {
    headline: string;
    professionalTitle: string;
    description: string;
    profileImageUrl: string | null;
    profileImageAlt: string;
    resumeUrl: string | null;
}

export async function saveHeroContentAction(
    input: SaveHeroInput,
): Promise<ActionResult<HeroContent>> {
    const headline = input.headline.trim();
    const professionalTitle = input.professionalTitle.trim();
    const description = input.description.trim();
    const resumeUrl = normalizeOptionalText(input.resumeUrl);
    const profileImageUrl = normalizeOptionalText(input.profileImageUrl);
    const profileImageAlt = input.profileImageAlt.trim() || "Profile portrait";

    const fieldErrors: Record<string, string> = {};
    if (!headline) fieldErrors.headline = "Headline is required.";
    if (!professionalTitle) {
        fieldErrors.professionalTitle = "Professional title is required.";
    }
    if (!description) fieldErrors.description = "Description is required.";

    if (Object.keys(fieldErrors).length > 0) {
        return {
            ok: false,
            error: "Please complete all required hero fields.",
            fieldErrors,
        };
    }

    return withAdminAction(async (supabase) => {
        const {data: previous} = await supabase
            .from("site_settings")
            .select("profile_image_url, profile_image_path")
            .eq("id", true)
            .maybeSingle();

        const nextPath = extractStoragePathFromUrl(profileImageUrl);

        const {data: updated, error} = await supabase
            .from("site_settings")
            .update({
                hero_headline: headline,
                hero_professional_title: professionalTitle,
                hero_description: description,
                hero_resume_url: resumeUrl,
                resume_url: resumeUrl,
                profile_image_url: profileImageUrl,
                profile_image_path: nextPath,
                profile_image_alt: profileImageAlt,
            })
            .eq("id", true)
            .select("*")
            .single();

        if (error || !updated) {
            return {ok: false, error: "Failed to save hero content."};
        }

        const previousTarget =
            previous?.profile_image_path ??
            extractStoragePathFromUrl(previous?.profile_image_url);
        if (previousTarget && previousTarget !== nextPath) {
            await deleteStorageObjects(supabase, [previousTarget]);
        }

        revalidatePortfolio(["hero"]);
        return {ok: true, data: mapHeroContent(updated)};
    });
}

/* ============================================================================
   4. Experience (Chronological start_date DESC)
   ============================================================================ */

export interface SaveExperienceInput {
    id?: string | null;
    companyName: string;
    companyLogoUrl: string | null;
    role: string;
    startDate: string;
    endDate: string | null;
    isCurrent: boolean;
    description: string | null;
    isVisible: boolean;
}

export async function saveExperienceAction(
    input: SaveExperienceInput,
): Promise<ActionResult<ExperienceEntry>> {
    const companyName = input.companyName.trim();
    const role = input.role.trim();
    const startDate = normalizeIsoDate(input.startDate);
    const endDate = input.isCurrent ? null : normalizeIsoDate(input.endDate);
    const description = normalizeOptionalText(input.description);
    const companyLogoUrl = normalizeOptionalText(input.companyLogoUrl);

    const fieldErrors: Record<string, string> = {};
    if (!companyName) fieldErrors.companyName = "Company name is required.";
    if (!role) fieldErrors.role = "Role / designation is required.";
    if (!startDate) fieldErrors.startDate = "Start date is required.";
    if (!input.isCurrent && !endDate) {
        fieldErrors.endDate = "End date is required unless currently working here.";
    } else if (startDate && endDate && endDate < startDate) {
        fieldErrors.endDate = "End date cannot be earlier than start date.";
    }

    if (Object.keys(fieldErrors).length > 0) {
        return {
            ok: false,
            error: "Please fix the highlighted fields.",
            fieldErrors,
        };
    }

    return withAdminAction(async (supabase) => {
        const payload = {
            company_name: companyName,
            company_logo_url: companyLogoUrl,
            company_logo_path: extractStoragePathFromUrl(companyLogoUrl),
            role,
            start_date: startDate!,
            end_date: endDate,
            is_current: input.isCurrent,
            description,
            is_visible: input.isVisible,
        };

        if (input.id && isUuid(input.id)) {
            const {data: previous} = await supabase
                .from("experiences")
                .select("company_logo_url, company_logo_path")
                .eq("id", input.id)
                .maybeSingle();

            const {data, error} = await supabase
                .from("experiences")
                .update(payload)
                .eq("id", input.id)
                .select("*")
                .single();

            if (error || !data) {
                return {ok: false, error: "Failed to update experience entry."};
            }

            const previousTarget =
                previous?.company_logo_path ??
                extractStoragePathFromUrl(previous?.company_logo_url);
            if (previousTarget && previousTarget !== payload.company_logo_path) {
                await deleteStorageObjects(supabase, [previousTarget]);
            }

            revalidatePortfolio(["experience"]);
            return {ok: true, data: mapExperience(data)};
        }

        const {data, error} = await supabase
            .from("experiences")
            .insert(payload)
            .select("*")
            .single();

        if (error || !data) {
            return {ok: false, error: "Failed to create experience entry."};
        }

        revalidatePortfolio(["experience"]);
        return {ok: true, data: mapExperience(data)};
    });
}

export async function toggleExperienceVisibilityAction(
    id: string,
    isVisible: boolean,
): Promise<ActionResult<{ id: string; isVisible: boolean }>> {
    return withAdminAction(async (supabase) => {
        const {error} = await supabase
            .from("experiences")
            .update({is_visible: isVisible})
            .eq("id", id);

        if (error) {
            return {ok: false, error: "Failed to update visibility."};
        }

        revalidatePortfolio(["experience"]);
        return {ok: true, data: {id, isVisible}};
    });
}

export async function deleteExperienceAction(
    id: string,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const {data: previous} = await supabase
            .from("experiences")
            .select("company_logo_url, company_logo_path")
            .eq("id", id)
            .maybeSingle();

        const {error} = await supabase.from("experiences").delete().eq("id", id);
        if (error) {
            return {ok: false, error: "Failed to delete experience entry."};
        }

        if (previous) {
            await deleteStorageObjects(supabase, [
                previous.company_logo_path ?? previous.company_logo_url,
            ]);
        }

        revalidatePortfolio(["experience"]);
        return {ok: true, data: {id}};
    });
}

/* ============================================================================
   5. Education (Chronological start_date DESC)
   ============================================================================ */

export interface SaveEducationInput {
    id?: string | null;
    institutionName: string;
    institutionLogoUrl: string | null;
    degree: string;
    field: string | null;
    startDate: string;
    endDate: string | null;
    cgpa: string | null;
    description: string | null;
    isVisible: boolean;
}

export async function saveEducationAction(
    input: SaveEducationInput,
): Promise<ActionResult<EducationEntry>> {
    const institutionName = input.institutionName.trim();
    const degree = input.degree.trim();
    const field = normalizeOptionalText(input.field);
    const startDate = normalizeIsoDate(input.startDate);
    const endDate = normalizeIsoDate(input.endDate);
    const cgpa = normalizeOptionalText(input.cgpa);
    const description = normalizeOptionalText(input.description);
    const institutionLogoUrl = normalizeOptionalText(input.institutionLogoUrl);

    const fieldErrors: Record<string, string> = {};
    if (!institutionName) {
        fieldErrors.institutionName = "Institution name is required.";
    }
    if (!degree) fieldErrors.degree = "Degree is required.";
    if (!startDate) fieldErrors.startDate = "Start date is required.";
    if (startDate && endDate && endDate < startDate) {
        fieldErrors.endDate = "End date cannot be earlier than start date.";
    }

    if (Object.keys(fieldErrors).length > 0) {
        return {
            ok: false,
            error: "Please fix the highlighted fields.",
            fieldErrors,
        };
    }

    return withAdminAction(async (supabase) => {
        const payload = {
            institution_name: institutionName,
            institution_logo_url: institutionLogoUrl,
            institution_logo_path: extractStoragePathFromUrl(institutionLogoUrl),
            degree,
            field,
            start_date: startDate!,
            end_date: endDate,
            cgpa,
            description,
            is_visible: input.isVisible,
        };

        if (input.id && isUuid(input.id)) {
            const {data: previous} = await supabase
                .from("education")
                .select("institution_logo_url, institution_logo_path")
                .eq("id", input.id)
                .maybeSingle();

            const {data, error} = await supabase
                .from("education")
                .update(payload)
                .eq("id", input.id)
                .select("*")
                .single();

            if (error || !data) {
                return {ok: false, error: "Failed to update education entry."};
            }

            const previousTarget =
                previous?.institution_logo_path ??
                extractStoragePathFromUrl(previous?.institution_logo_url);
            if (previousTarget && previousTarget !== payload.institution_logo_path) {
                await deleteStorageObjects(supabase, [previousTarget]);
            }

            revalidatePortfolio(["education"]);
            return {ok: true, data: mapEducation(data)};
        }

        const {data, error} = await supabase
            .from("education")
            .insert(payload)
            .select("*")
            .single();

        if (error || !data) {
            return {ok: false, error: "Failed to create education entry."};
        }

        revalidatePortfolio(["education"]);
        return {ok: true, data: mapEducation(data)};
    });
}

export async function toggleEducationVisibilityAction(
    id: string,
    isVisible: boolean,
): Promise<ActionResult<{ id: string; isVisible: boolean }>> {
    return withAdminAction(async (supabase) => {
        const {error} = await supabase
            .from("education")
            .update({is_visible: isVisible})
            .eq("id", id);

        if (error) {
            return {ok: false, error: "Failed to update visibility."};
        }

        revalidatePortfolio(["education"]);
        return {ok: true, data: {id, isVisible}};
    });
}

export async function deleteEducationAction(
    id: string,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const {data: previous} = await supabase
            .from("education")
            .select("institution_logo_url, institution_logo_path")
            .eq("id", id)
            .maybeSingle();

        const {error} = await supabase.from("education").delete().eq("id", id);
        if (error) {
            return {ok: false, error: "Failed to delete education entry."};
        }

        if (previous) {
            await deleteStorageObjects(supabase, [
                previous.institution_logo_path ?? previous.institution_logo_url,
            ]);
        }

        revalidatePortfolio(["education"]);
        return {ok: true, data: {id}};
    });
}

/* ============================================================================
   6. Projects
   ============================================================================ */

export interface SaveProjectInput {
    id?: string | null;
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
}

export async function saveProjectAction(
    input: SaveProjectInput,
): Promise<ActionResult<Project>> {
    const name = input.name.trim();
    const slug = slugify(input.slug || name);
    const shortDescription = input.shortDescription.trim();
    const coverImageUrl = normalizeOptionalText(input.coverImageUrl);
    const coverImageAlt = normalizeOptionalText(input.coverImageAlt);
    const githubUrl = normalizeOptionalText(input.githubUrl);
    const liveUrl = normalizeOptionalText(input.liveUrl);
    const technologies = input.technologies
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

    const fieldErrors: Record<string, string> = {};
    if (!name) fieldErrors.name = "Project name is required.";
    if (!slug) fieldErrors.slug = "A valid URL slug is required.";
    if (!shortDescription) {
        fieldErrors.shortDescription = "Short description is required.";
    }
    if (githubUrl && !isValidHttpUrl(githubUrl)) {
        fieldErrors.githubUrl = "Enter a valid URL starting with https://";
    }
    if (liveUrl && !isValidHttpUrl(liveUrl)) {
        fieldErrors.liveUrl = "Enter a valid URL starting with https://";
    }

    if (Object.keys(fieldErrors).length > 0) {
        return {
            ok: false,
            error: "Please fix the highlighted fields.",
            fieldErrors,
        };
    }

    return withAdminAction(async (supabase) => {
        const payload = {
            name,
            slug,
            short_description: shortDescription,
            cover_image_url: coverImageUrl,
            cover_image_path: extractStoragePathFromUrl(coverImageUrl),
            cover_image_alt: coverImageAlt,
            technologies,
            github_url: githubUrl,
            live_url: liveUrl,
            is_visible: input.isVisible,
            is_featured: input.isFeatured,
        };

        if (input.id && isUuid(input.id)) {
            const {data: previous} = await supabase
                .from("projects")
                .select("cover_image_url, cover_image_path")
                .eq("id", input.id)
                .maybeSingle();

            const {data, error} = await supabase
                .from("projects")
                .update(payload)
                .eq("id", input.id)
                .select("*")
                .single();

            if (error || !data) {
                if (error?.code === "23505") {
                    return {
                        ok: false,
                        error: "Another project already uses this slug.",
                        fieldErrors: {slug: "Another project already uses this slug."},
                    };
                }
                return {ok: false, error: "Failed to update project."};
            }

            const previousTarget =
                previous?.cover_image_path ??
                extractStoragePathFromUrl(previous?.cover_image_url);
            if (previousTarget && previousTarget !== payload.cover_image_path) {
                await deleteStorageObjects(supabase, [previousTarget]);
            }

            revalidatePortfolio(["projects"]);
            return {ok: true, data: mapProject(data)};
        }

        const {data: existing} = await supabase
            .from("projects")
            .select("sort_order")
            .order("sort_order", {ascending: false})
            .limit(1);

        const nextOrder = (existing?.[0]?.sort_order ?? 0) + 1;

        const {data, error} = await supabase
            .from("projects")
            .insert({...payload, sort_order: nextOrder})
            .select("*")
            .single();

        if (error || !data) {
            if (error?.code === "23505") {
                return {
                    ok: false,
                    error: "Another project already uses this slug.",
                    fieldErrors: {slug: "Another project already uses this slug."},
                };
            }
            return {ok: false, error: "Failed to create project."};
        }

        revalidatePortfolio(["projects"]);
        return {ok: true, data: mapProject(data)};
    });
}

export async function toggleProjectFlagAction(
    id: string,
    field: "isVisible" | "isFeatured",
    value: boolean,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const patch =
            field === "isVisible" ? {is_visible: value} : {is_featured: value};

        const {error} = await supabase.from("projects").update(patch).eq("id", id);
        if (error) {
            return {ok: false, error: "Failed to update project status."};
        }

        revalidatePortfolio(["projects"]);
        return {ok: true, data: {id}};
    });
}

export async function reorderProjectsAction(
    orderedIds: string[],
): Promise<ActionResult<{ orderedIds: string[] }>> {
    if (orderedIds.length === 0) {
        return {ok: true, data: {orderedIds: []}};
    }

    return withAdminAction(async (supabase) => {
        for (let idx = 0; idx < orderedIds.length; idx++) {
            const id = orderedIds[idx];
            if (!isUuid(id)) {
                return {ok: false, error: "Invalid project identifier."};
            }

            const {error} = await supabase
                .from("projects")
                .update({sort_order: idx + 1})
                .eq("id", id);

            if (error) {
                return {ok: false, error: "Failed to reorder projects."};
            }
        }

        revalidatePortfolio(["projects"]);
        return {ok: true, data: {orderedIds}};
    });
}

export async function deleteProjectAction(
    id: string,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const {data: previous} = await supabase
            .from("projects")
            .select("cover_image_url, cover_image_path")
            .eq("id", id)
            .maybeSingle();

        const {error} = await supabase.from("projects").delete().eq("id", id);
        if (error) {
            return {ok: false, error: "Failed to delete project."};
        }

        if (previous) {
            await deleteStorageObjects(supabase, [
                previous.cover_image_path ?? previous.cover_image_url,
            ]);
        }

        const {data: remaining} = await supabase
            .from("projects")
            .select("id")
            .order("sort_order", {ascending: true})
            .order("created_at", {ascending: false});

        for (let idx = 0; idx < (remaining?.length ?? 0); idx++) {
            await supabase
                .from("projects")
                .update({sort_order: idx + 1})
                .eq("id", remaining![idx].id);
        }

        revalidatePortfolio(["projects"]);
        return {ok: true, data: {id}};
    });
}

/* ============================================================================
   7. Photography
   ============================================================================ */

export interface SavePhotoInput {
    id?: string | null;
    title: string;
    imageUrl: string | null;
    width?: number;
    height?: number;
    description: string | null;
    location: string | null;
    captureDate: string | null;
    captureTime?: string | null;
    camera: string | null;
    lens: string | null;
    focalLength: string | null;
    aperture: string | null;
    shutterSpeed: string | null;
    iso: string | null;
    isVisible: boolean;
    isFeatured: boolean;
}

function normalizeCaptureTime(
    rawTime: string | null | undefined,
    precision: "year" | "month" | "day" | null,
): string | null {
    if (precision !== "day" || !rawTime) return null;
    const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(
        rawTime.trim(),
    );
    if (!match) return null;
    return `${match[1]}:${match[2]}:${match[3] ?? "00"}`;
}

export async function savePhotoAction(
    input: SavePhotoInput,
): Promise<ActionResult<Photo>> {
    const imageUrl = normalizeOptionalText(input.imageUrl);
    const parsedCaptureDate = parsePartialIsoDate(input.captureDate);

    const fieldErrors: Record<string, string> = {};
    if (!imageUrl) {
        fieldErrors.imageUrl = "Please upload a photograph before saving.";
    }
    if (!parsedCaptureDate.valid) {
        fieldErrors.captureDate =
            "Enter a valid year, month & year, or exact capture date.";
    }

    if (Object.keys(fieldErrors).length > 0) {
        return {
            ok: false,
            error: fieldErrors.imageUrl ?? fieldErrors.captureDate ?? "Invalid photograph details.",
            fieldErrors,
        };
    }

    if (!parsedCaptureDate.valid || !imageUrl) {
        return {ok: false, error: "Invalid photograph details."};
    }

    return withAdminAction(async (supabase) => {
        const payload = {
            title: input.title.trim() || "Untitled photograph",
            image_url: imageUrl,
            image_path: extractStoragePathFromUrl(imageUrl),
            thumbnail_url: imageUrl,
            width: input.width && input.width > 0 ? Math.round(input.width) : 1200,
            height:
                input.height && input.height > 0 ? Math.round(input.height) : 900,
            description: normalizeOptionalText(input.description),
            location: normalizeOptionalText(input.location),
            capture_date: parsedCaptureDate.date,
            capture_date_precision: parsedCaptureDate.precision,
            capture_time: normalizeCaptureTime(
                input.captureTime,
                parsedCaptureDate.precision,
            ),
            camera: normalizeOptionalText(input.camera),
            lens: normalizeOptionalText(input.lens),
            focal_length: normalizeOptionalText(input.focalLength),
            aperture: normalizeOptionalText(input.aperture),
            shutter_speed: normalizeOptionalText(input.shutterSpeed),
            iso: normalizeOptionalText(input.iso),
            is_visible: input.isVisible,
            is_featured: input.isFeatured,
        };

        if (input.id && isUuid(input.id)) {
            const {data: previous} = await supabase
                .from("photos")
                .select("image_url, image_path, thumbnail_url")
                .eq("id", input.id)
                .maybeSingle();

            const {data, error} = await supabase
                .from("photos")
                .update(payload)
                .eq("id", input.id)
                .select("*")
                .single();

            if (error || !data) {
                console.error("[admin] Failed to update photograph:", error);
                if (
                    error &&
                    (error.code === "PGRST204" || error.code === "42703") &&
                    error.message.includes("capture_date_precision")
                ) {
                    return {
                        ok: false,
                        error:
                            "Database migration 004_add_photo_capture_date_precision.sql needs to be run in the Supabase SQL Editor.",
                    };
                }
                if (
                    error &&
                    (error.code === "PGRST204" || error.code === "42703") &&
                    error.message.includes("capture_time")
                ) {
                    return {
                        ok: false,
                        error:
                            "Database migration 007_add_photo_capture_time.sql needs to be run in the Supabase SQL Editor.",
                    };
                }
                return {ok: false, error: "Failed to update photograph."};
            }

            const obsoleteTargets = [
                previous?.image_path ?? extractStoragePathFromUrl(previous?.image_url),
                extractStoragePathFromUrl(previous?.thumbnail_url),
            ].filter((target): target is string =>
                Boolean(target && target !== payload.image_path),
            );
            if (obsoleteTargets.length > 0) {
                await deleteStorageObjects(supabase, obsoleteTargets);
            }

            revalidatePortfolio(["photography"]);
            return {ok: true, data: mapPhoto(data)};
        }

        const {data, error} = await supabase
            .from("photos")
            .insert(payload)
            .select("*")
            .single();

        if (error || !data) {
            console.error("[admin] Failed to save photograph:", error);
            if (
                error &&
                (error.code === "PGRST204" || error.code === "42703") &&
                error.message.includes("capture_date_precision")
            ) {
                return {
                    ok: false,
                    error:
                        "Database migration 004_add_photo_capture_date_precision.sql needs to be run in the Supabase SQL Editor.",
                };
            }
            if (
                error &&
                (error.code === "PGRST204" || error.code === "42703") &&
                error.message.includes("capture_time")
            ) {
                return {
                    ok: false,
                    error:
                        "Database migration 007_add_photo_capture_time.sql needs to be run in the Supabase SQL Editor.",
                };
            }
            return {ok: false, error: "Failed to save photograph."};
        }

        revalidatePortfolio(["photography"]);
        return {ok: true, data: mapPhoto(data)};
    });
}

export async function togglePhotoFlagAction(
    id: string,
    field: "isVisible" | "isFeatured",
    value: boolean,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const patch =
            field === "isVisible" ? {is_visible: value} : {is_featured: value};

        const {error} = await supabase.from("photos").update(patch).eq("id", id);
        if (error) {
            return {ok: false, error: "Failed to update photograph status."};
        }

        revalidatePortfolio(["photography"]);
        return {ok: true, data: {id}};
    });
}

export async function deletePhotoAction(
    id: string,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const {data: previous} = await supabase
            .from("photos")
            .select("image_url, image_path, thumbnail_url")
            .eq("id", id)
            .maybeSingle();

        const {error} = await supabase.from("photos").delete().eq("id", id);
        if (error) {
            return {ok: false, error: "Failed to delete photograph."};
        }

        if (previous) {
            await deleteStorageObjects(supabase, [
                previous.image_path ?? previous.image_url,
                previous.thumbnail_url,
            ]);
        }

        revalidatePortfolio(["photography"]);
        return {ok: true, data: {id}};
    });
}

/* ============================================================================
   8. Achievements & Achievement Media (Image-Only)
   ============================================================================ */

export interface SaveAchievementInput {
    id?: string | null;
    date: string;
    title: string;
    organization: string;
    organizationLogoUrl: string | null;
    description: string | null;
    isVisible: boolean;
}

export async function saveAchievementAction(
    input: SaveAchievementInput,
): Promise<ActionResult<Achievement>> {
    const date = normalizeIsoDate(input.date);
    const title = input.title.trim();
    const organization = input.organization.trim();
    const organizationLogoUrl = normalizeOptionalText(input.organizationLogoUrl);
    const description = normalizeOptionalText(input.description);

    const fieldErrors: Record<string, string> = {};
    if (!date) fieldErrors.date = "Date is required.";
    if (!title) fieldErrors.title = "Achievement title is required.";
    if (!organization) fieldErrors.organization = "Organization is required.";

    if (Object.keys(fieldErrors).length > 0) {
        return {
            ok: false,
            error: "Please fix the highlighted fields.",
            fieldErrors,
        };
    }

    return withAdminAction(async (supabase) => {
        const payload = {
            achievement_date: date!,
            title,
            organization,
            organization_logo_url: organizationLogoUrl,
            organization_logo_path: extractStoragePathFromUrl(organizationLogoUrl),
            description,
            is_visible: input.isVisible,
        };

        if (input.id && isUuid(input.id)) {
            const {data: previous} = await supabase
                .from("achievements")
                .select("organization_logo_url, organization_logo_path")
                .eq("id", input.id)
                .maybeSingle();

            const {data, error} = await supabase
                .from("achievements")
                .update(payload)
                .eq("id", input.id)
                .select("*")
                .single();

            if (error || !data) {
                return {ok: false, error: "Failed to update achievement."};
            }

            const previousTarget =
                previous?.organization_logo_path ??
                extractStoragePathFromUrl(previous?.organization_logo_url);
            if (
                previousTarget &&
                previousTarget !== payload.organization_logo_path
            ) {
                await deleteStorageObjects(supabase, [previousTarget]);
            }

            const {data: mediaRows} = await supabase
                .from("achievement_media")
                .select("*")
                .eq("achievement_id", data.id)
                .order("sort_order", {ascending: true});

            revalidatePortfolio(["achievements"]);
            return {ok: true, data: mapAchievement(data, mediaRows ?? [])};
        }

        const {data, error} = await supabase
            .from("achievements")
            .insert(payload)
            .select("*")
            .single();

        if (error || !data) {
            return {ok: false, error: "Failed to create achievement."};
        }

        revalidatePortfolio(["achievements"]);
        return {ok: true, data: mapAchievement(data, [])};
    });
}

export async function toggleAchievementVisibilityAction(
    id: string,
    isVisible: boolean,
): Promise<ActionResult<{ id: string; isVisible: boolean }>> {
    return withAdminAction(async (supabase) => {
        const {error} = await supabase
            .from("achievements")
            .update({is_visible: isVisible})
            .eq("id", id);

        if (error) {
            return {ok: false, error: "Failed to update achievement visibility."};
        }

        revalidatePortfolio(["achievements"]);
        return {ok: true, data: {id, isVisible}};
    });
}

export async function deleteAchievementAction(
    id: string,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const [achievementRes, mediaRes] = await Promise.all([
            supabase
                .from("achievements")
                .select("organization_logo_url, organization_logo_path")
                .eq("id", id)
                .maybeSingle(),
            supabase
                .from("achievement_media")
                .select("image_url, image_path")
                .eq("achievement_id", id),
        ]);

        const {error} = await supabase.from("achievements").delete().eq("id", id);
        if (error) {
            return {ok: false, error: "Failed to delete achievement."};
        }

        const storageTargets: Array<string | null | undefined> = [
            achievementRes.data?.organization_logo_path ??
            achievementRes.data?.organization_logo_url,
            ...(mediaRes.data ?? []).map((row) => row.image_path ?? row.image_url),
        ];

        await deleteStorageObjects(supabase, storageTargets);

        revalidatePortfolio(["achievements"]);
        return {ok: true, data: {id}};
    });
}

export interface SaveAchievementMediaInput {
    id?: string | null;
    achievementId: string;
    imageUrl: string | null;
    altText: string;
    caption: string | null;
}

export async function saveAchievementMediaAction(
    input: SaveAchievementMediaInput,
): Promise<ActionResult<AchievementMedia>> {
    const imageUrl = normalizeOptionalText(input.imageUrl);
    const altText = input.altText.trim();
    const caption = normalizeOptionalText(input.caption);

    const fieldErrors: Record<string, string> = {};
    if (!imageUrl) {
        fieldErrors.imageUrl =
            "Please upload an image file (achievement media is image-only).";
    }
    if (!altText) {
        fieldErrors.altText =
            "Descriptive alt text is required for accessibility.";
    }

    if (Object.keys(fieldErrors).length > 0) {
        return {
            ok: false,
            error: "Please fix the highlighted fields.",
            fieldErrors,
        };
    }

    return withAdminAction(async (supabase) => {
        if (input.id && isUuid(input.id)) {
            const {data: previous} = await supabase
                .from("achievement_media")
                .select("image_url, image_path")
                .eq("id", input.id)
                .maybeSingle();

            const nextImagePath = extractStoragePathFromUrl(imageUrl);
            const {data, error} = await supabase
                .from("achievement_media")
                .update({
                    image_url: imageUrl!,
                    image_path: nextImagePath,
                    alt_text: altText,
                    caption,
                })
                .eq("id", input.id)
                .select("*")
                .single();

            if (error || !data) {
                return {ok: false, error: "Failed to update media item."};
            }

            const previousTarget =
                previous?.image_path ??
                extractStoragePathFromUrl(previous?.image_url);
            if (previousTarget && previousTarget !== nextImagePath) {
                await deleteStorageObjects(supabase, [previousTarget]);
            }

            revalidatePortfolio(["achievements"]);
            return {ok: true, data: mapAchievementMedia(data)};
        }

        const {data: existing} = await supabase
            .from("achievement_media")
            .select("sort_order")
            .eq("achievement_id", input.achievementId)
            .order("sort_order", {ascending: false})
            .limit(1);

        const nextOrder = (existing?.[0]?.sort_order ?? 0) + 1;

        const {data, error} = await supabase
            .from("achievement_media")
            .insert({
                achievement_id: input.achievementId,
                image_url: imageUrl!,
                image_path: extractStoragePathFromUrl(imageUrl),
                alt_text: altText,
                caption,
                sort_order: nextOrder,
            })
            .select("*")
            .single();

        if (error || !data) {
            return {ok: false, error: "Failed to add gallery image."};
        }

        revalidatePortfolio(["achievements"]);
        return {ok: true, data: mapAchievementMedia(data)};
    });
}

export async function reorderAchievementMediaAction(
    achievementId: string,
    orderedIds: string[],
): Promise<ActionResult<{ achievementId: string }>> {
    return withAdminAction(async (supabase) => {
        for (let idx = 0; idx < orderedIds.length; idx++) {
            const {error} = await supabase
                .from("achievement_media")
                .update({sort_order: idx + 1})
                .eq("id", orderedIds[idx])
                .eq("achievement_id", achievementId);

            if (error) {
                return {ok: false, error: "Failed to reorder gallery images."};
            }
        }

        revalidatePortfolio(["achievements"]);
        return {ok: true, data: {achievementId}};
    });
}

export async function deleteAchievementMediaAction(
    mediaId: string,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const {data: target} = await supabase
            .from("achievement_media")
            .select("id, achievement_id, image_url, image_path")
            .eq("id", mediaId)
            .maybeSingle();

        const {error} = await supabase
            .from("achievement_media")
            .delete()
            .eq("id", mediaId);

        if (error) {
            return {ok: false, error: "Failed to remove gallery image."};
        }

        if (target) {
            await deleteStorageObjects(supabase, [
                target.image_path ?? target.image_url,
            ]);

            const {data: remaining} = await supabase
                .from("achievement_media")
                .select("id")
                .eq("achievement_id", target.achievement_id)
                .order("sort_order", {ascending: true});

            for (let idx = 0; idx < (remaining?.length ?? 0); idx++) {
                await supabase
                    .from("achievement_media")
                    .update({sort_order: idx + 1})
                    .eq("id", remaining![idx].id);
            }
        }

        revalidatePortfolio(["achievements"]);
        return {ok: true, data: {id: mediaId}};
    });
}

/* ============================================================================
   9. Contact Messages
   ============================================================================ */

export async function setContactMessageReadAction(
    id: string,
    isRead: boolean,
): Promise<ActionResult<{ id: string; isRead: boolean }>> {
    return withAdminAction(async (supabase) => {
        const {error} = await supabase
            .from("contact_messages")
            .update({is_read: isRead})
            .eq("id", id);

        if (error) {
            return {ok: false, error: "Failed to update message status."};
        }

        revalidatePortfolio(["messages"]);
        return {ok: true, data: {id, isRead}};
    });
}

export async function deleteContactMessageAction(
    id: string,
): Promise<ActionResult<{ id: string }>> {
    return withAdminAction(async (supabase) => {
        const {error} = await supabase
            .from("contact_messages")
            .delete()
            .eq("id", id);

        if (error) {
            return {ok: false, error: "Failed to delete contact message."};
        }

        revalidatePortfolio(["messages"]);
        return {ok: true, data: {id}};
    });
}
