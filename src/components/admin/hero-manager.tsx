"use client";

import {useEffect, useRef, useState, type FormEvent} from "react";
import {
    ArrowUpRightIcon,
    CheckIcon,
    CircleNotchIcon,
    FloppyDiskIcon,
} from "@phosphor-icons/react";
import {
    Button,
    Card,
    CardContent,
    ImageUploadField,
    Input,
    ShimmerNativeImage,
    Textarea,
} from "@/components/ui";
import {saveHeroContentAction} from "@/lib/actions/admin";
import {getInitials} from "@/lib/formatters";
import {usePendingUploads} from "@/lib/media/use-pending-uploads";
import type {HeroContent} from "@/types/portfolio";

interface HeroErrors {
    headline?: string;
    professionalTitle?: string;
    description?: string;
}

export function HeroManager({initialHero}: { initialHero: HeroContent }) {
    const [hero, setHero] = useState<HeroContent>(initialHero);
    const [errors, setErrors] = useState<HeroErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const savedTimerRef = useRef<number | null>(null);
    const pendingProfileImage = usePendingUploads();

    useEffect(() => {
        return () => {
            if (savedTimerRef.current !== null) {
                window.clearTimeout(savedTimerRef.current);
            }
        };
    }, []);

    function updateField<K extends keyof HeroContent>(
        field: K,
        value: HeroContent[K],
    ) {
        setHero((prev) => ({...prev, [field]: value}));
        setSaved(false);
        setSubmitError(null);
        if (field in errors) {
            setErrors((prev) => ({...prev, [field]: undefined}));
        }
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const nextErrors: HeroErrors = {};
        if (!hero.headline.trim()) nextErrors.headline = "Headline is required.";
        if (!hero.professionalTitle.trim()) {
            nextErrors.professionalTitle = "Professional title is required.";
        }
        if (!hero.description.trim()) {
            nextErrors.description = "Description is required.";
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            setSaved(false);
            return;
        }

        setErrors({});
        setSubmitError(null);
        setIsSaving(true);

        try {
            const result = await saveHeroContentAction({
                headline: hero.headline,
                professionalTitle: hero.professionalTitle,
                description: hero.description,
                profileImageUrl: hero.profileImageUrl,
                profileImageAlt: hero.profileImageAlt,
                resumeUrl: hero.resumeUrl,
            });

            if (!result.ok) {
                if (result.fieldErrors) {
                    setErrors(result.fieldErrors);
                }
                setSubmitError(result.error);
                return;
            }

            pendingProfileImage.commitSaved(result.data.profileImageUrl);
            setHero(result.data);
            setSaved(true);
            if (savedTimerRef.current !== null) {
                window.clearTimeout(savedTimerRef.current);
            }
            savedTimerRef.current = window.setTimeout(() => setSaved(false), 2000);
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
            <form onSubmit={handleSubmit} noValidate className="space-y-5">

                <Card>
                    <CardContent className="space-y-4">
                        <Input
                            label="Headline"
                            required
                            placeholder="Hi, I'm Divyansh Gemini."
                            value={hero.headline}
                            onChange={(event) => updateField("headline", event.target.value)}
                            error={errors.headline}
                        />

                        <Input
                            label="Professional title"
                            required
                            placeholder="Android App Developer"
                            value={hero.professionalTitle}
                            onChange={(event) =>
                                updateField("professionalTitle", event.target.value)
                            }
                            error={errors.professionalTitle}
                        />

                        <Textarea
                            label="Short bio description"
                            required
                            rows={4}
                            value={hero.description}
                            onChange={(event) =>
                                updateField("description", event.target.value)
                            }
                            error={errors.description}
                        />

                        <Input
                            label="Resume URL"
                            type="url"
                            placeholder="https://example.com/resume.pdf"
                            value={hero.resumeUrl ?? ""}
                            onChange={(event) =>
                                updateField("resumeUrl", event.target.value || null)
                            }
                            helperText="Leave empty to hide the Resume button from the hero section."
                        />

                        <ImageUploadField
                            label="Profile image"
                            uploadCategory="profile"
                            value={hero.profileImageUrl}
                            onChange={(url) => updateField("profileImageUrl", url)}
                            pendingUploads={pendingProfileImage}
                            aspectClassName="h-28 w-28 rounded-[var(--radius-2xl)]"
                        />
                    </CardContent>
                </Card>

                <div className="flex items-center justify-end gap-3">
                    {submitError && (
                        <p role="alert" className="text-xs text-status-error-ink">
                            {submitError}
                        </p>
                    )}
                    <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        isLoading={isSaving}
                    >
                        {isSaving ? (
                            <>
                                <CircleNotchIcon
                                    size={16}
                                    weight="bold"
                                    aria-hidden="true"
                                    className="animate-spin"
                                />
                                <span>Saving...</span>
                            </>
                        ) : saved ? (
                            <>
                                <CheckIcon size={16} weight="bold" aria-hidden="true"/>
                                <span>Saved</span>
                            </>
                        ) : (
                            <>
                                <FloppyDiskIcon size={16} weight="bold" aria-hidden="true"/>
                                <span>Save hero content</span>
                            </>
                        )}
                    </Button>
                </div>
            </form>

            {/* Live Preview Panel */}
            <aside aria-label="Hero preview">
                <Card className="sticky top-[calc(var(--header-height)+1.5rem)]">
                    <CardContent className="space-y-5">
                        <p className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                            Live Preview
                        </p>

                        <div
                            className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated p-5">
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="text-base font-bold tracking-tight text-ink-primary">
                                        {hero.headline || "Hi, I'm Divyansh Gemini."}
                                    </p>
                                    <p className="mt-1 text-xs font-medium text-ink-secondary">
                                        {hero.professionalTitle || "Professional Title"}
                                    </p>
                                </div>

                                <div
                                    className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-xl)] border border-border-subtle bg-surface-subtle">
                                    {hero.profileImageUrl ? (
                                        <ShimmerNativeImage
                                            src={hero.profileImageUrl}
                                            alt={hero.profileImageAlt}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div
                                            className="flex h-full w-full items-center justify-center bg-dot-grid text-xs font-bold text-ink-muted">
                                            {getInitials(hero.headline || "DG")}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <p className="text-xs leading-relaxed text-ink-secondary">
                                {hero.description || "Your introduction description appears here."}
                            </p>

                            {hero.resumeUrl && (
                                <div>
                  <span
                      className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border border-border-default bg-surface-page px-3 py-1 text-xs font-medium text-ink-primary">
                    <span>Resume</span>
                    <ArrowUpRightIcon size={12} weight="bold" aria-hidden="true"/>
                  </span>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </aside>
        </div>
    );
}
