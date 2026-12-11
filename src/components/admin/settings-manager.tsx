"use client";

import {useCallback, useEffect, useRef, useState, type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {
    CheckIcon,
    CircleNotchIcon,
    FloppyDiskIcon,
    PlusIcon,
    TrashIcon,
} from "@phosphor-icons/react";
import {
    BrandIcon,
    Button,
    Card,
    CardContent,
    ConfirmDialog,
    DragHandle,
    Input,
    Select,
    Textarea,
    useDragReorder,
} from "@/components/ui";
import {saveSiteSettingsAction} from "@/lib/actions/admin";
import {cn} from "@/lib/cn";
import type {SiteSettings, SocialLink, SocialPlatform} from "@/types/portfolio";

const PLATFORM_OPTIONS: Array<{ value: SocialPlatform; label: string }> = [
    {value: "github", label: "GitHub"},
    {value: "linkedin", label: "LinkedIn"},
    {value: "x", label: "X"},
    {value: "stackoverflow", label: "Stack Overflow"},
    {value: "medium", label: "Medium"},
    {value: "other", label: "Other"},
];

interface SettingsErrors {
    name?: string;
    professionalTitle?: string;
    email?: string;
    copyrightText?: string;
    socialLinks?: Record<string, string>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidUrl(url: string): boolean {
    return /^https?:\/\/.+/i.test(url.trim());
}

export function SettingsManager({
                                    initialSettings,
                                }: {
    initialSettings: SiteSettings;
}) {
    const router = useRouter();
    const [settings, setSettings] = useState<SiteSettings>(initialSettings);
    const [errors, setErrors] = useState<SettingsErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [deletingSocial, setDeletingSocial] = useState<SocialLink | null>(null);
    const savedTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (savedTimerRef.current !== null) {
                window.clearTimeout(savedTimerRef.current);
            }
        };
    }, []);

    function updateField<K extends keyof SiteSettings>(
        field: K,
        value: SiteSettings[K],
    ) {
        setSettings((prev) => ({...prev, [field]: value}));
        setSaved(false);
        if (field in errors) {
            setErrors((prev) => ({...prev, [field]: undefined}));
        }
    }

    function handleAddSocialLink() {
        const nextOrder =
            settings.socialLinks.length > 0
                ? Math.max(...settings.socialLinks.map((item) => item.sortOrder)) + 1
                : 1;

        const newLink: SocialLink = {
            id: `social-${Date.now()}`,
            platform: "other",
            label: "",
            url: "",
            sortOrder: nextOrder,
        };

        updateField("socialLinks", [...settings.socialLinks, newLink]);
    }

    function handleSocialChange(
        id: string,
        patch: Partial<Omit<SocialLink, "id">>,
    ) {
        updateField(
            "socialLinks",
            settings.socialLinks.map((link) =>
                link.id === id ? {...link, ...patch} : link,
            ),
        );
        if (errors.socialLinks?.[id]) {
            setErrors((prev) => {
                const nextSocialErrors = {...prev.socialLinks};
                delete nextSocialErrors[id];
                return {...prev, socialLinks: nextSocialErrors};
            });
        }
    }

    const handleReorderSocialLinks = useCallback((reordered: SocialLink[]) => {
        setSettings((prev) => ({
            ...prev,
            socialLinks: reordered.map((item, idx) => ({
                ...item,
                sortOrder: idx + 1,
            })),
        }));
        setSaved(false);
    }, []);

    const getSocialLinkId = useCallback((link: SocialLink) => link.id, []);

    const socialDrag = useDragReorder({
        items: settings.socialLinks,
        getId: getSocialLinkId,
        onReorder: handleReorderSocialLinks,
        dragWholeRow: false,
    });

    function confirmDeleteSocial() {
        if (!deletingSocial) return;
        const remaining = settings.socialLinks
            .filter((link) => link.id !== deletingSocial.id)
            .map((link, idx) => ({...link, sortOrder: idx + 1}));
        updateField("socialLinks", remaining);
        setDeletingSocial(null);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const nextErrors: SettingsErrors = {};
        const socialErrors: Record<string, string> = {};

        if (!settings.name.trim()) {
            nextErrors.name = "Name is required.";
        }
        if (!settings.professionalTitle.trim()) {
            nextErrors.professionalTitle = "Professional title is required.";
        }
        if (!settings.email.trim() || !EMAIL_PATTERN.test(settings.email.trim())) {
            nextErrors.email = "Enter a valid contact email address.";
        }
        if (!settings.copyrightText.trim()) {
            nextErrors.copyrightText = "Copyright text is required.";
        }

        for (const link of settings.socialLinks) {
            if (!link.label.trim()) {
                socialErrors[link.id] = "Label is required.";
            } else if (!isValidUrl(link.url)) {
                socialErrors[link.id] = "Enter a valid URL starting with https://";
            }
        }

        if (Object.keys(socialErrors).length > 0) {
            nextErrors.socialLinks = socialErrors;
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
            const result = await saveSiteSettingsAction({
                name: settings.name,
                professionalTitle: settings.professionalTitle,
                email: settings.email,
                copyrightText: settings.copyrightText,
                siteDescription: settings.siteDescription,
                socialLinks: settings.socialLinks,
            });

            if (!result.ok) {
                setSubmitError(result.error);
                return;
            }

            setSettings(result.data);
            setSaved(true);
            router.refresh();
            if (savedTimerRef.current !== null) {
                window.clearTimeout(savedTimerRef.current);
            }
            savedTimerRef.current = window.setTimeout(() => setSaved(false), 2000);
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
            {/* Global Identity */}
            <Card>
                <CardContent className="space-y-5">
                    <h2 className="text-sm font-bold text-ink-primary">
                        Global Identity &amp; Footer
                    </h2>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="Full name"
                            required
                            value={settings.name}
                            onChange={(event) => updateField("name", event.target.value)}
                            error={errors.name}
                        />
                        <Input
                            label="Professional title"
                            required
                            value={settings.professionalTitle}
                            onChange={(event) =>
                                updateField("professionalTitle", event.target.value)
                            }
                            error={errors.professionalTitle}
                        />
                        <Input
                            label="Public email"
                            type="email"
                            required
                            value={settings.email}
                            onChange={(event) => updateField("email", event.target.value)}
                            error={errors.email}
                        />
                        <Input
                            label="Copyright text"
                            required
                            value={settings.copyrightText}
                            onChange={(event) =>
                                updateField("copyrightText", event.target.value)
                            }
                            error={errors.copyrightText}
                        />
                    </div>

                    <Textarea
                        label="Site meta description"
                        rows={3}
                        value={settings.siteDescription}
                        onChange={(event) =>
                            updateField("siteDescription", event.target.value)
                        }
                        helperText="Used for search engine snippets and social sharing previews."
                    />
                </CardContent>
            </Card>

            {/* Social Links */}
            <Card>
                <CardContent className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-sm font-bold text-ink-primary">Social Links</h2>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleAddSocialLink}
                        >
                            <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                            <span>Add link</span>
                        </Button>
                    </div>

                    {settings.socialLinks.length === 0 ? (
                        <p className="rounded-[var(--radius-lg)] border border-dashed border-border-default p-6 text-center text-xs text-ink-muted">
                            No social links configured yet.
                        </p>
                    ) : (
                        <div className="space-y-3" {...socialDrag.containerProps}>
                            {settings.socialLinks.map((link, index) => {
                                const {
                                    isDragging,
                                    indicatorPosition,
                                    ...itemProps
                                } = socialDrag.getItemProps(link.id);

                                return (
                                    <div
                                        key={link.id}
                                        {...itemProps}
                                        className={cn(
                                            "relative rounded-[var(--radius-lg)] border bg-surface-elevated p-3.5 transition-all",
                                            isDragging
                                                ? "border-border-strong opacity-50"
                                                : "border-border-subtle",
                                        )}
                                    >
                                        {indicatorPosition === "before" && (
                                            <div
                                                aria-hidden="true"
                                                className="pointer-events-none absolute -top-2 right-2 left-2 h-0.5 rounded-full bg-ink-primary"
                                            />
                                        )}
                                        {indicatorPosition === "after" && (
                                            <div
                                                aria-hidden="true"
                                                className="pointer-events-none absolute right-2 -bottom-2 left-2 h-0.5 rounded-full bg-ink-primary"
                                            />
                                        )}

                                        <div
                                            className="grid grid-cols-1 items-start gap-3 md:grid-cols-[auto_auto_11rem_12rem_minmax(0,1fr)_auto]">
                                            <div className="flex items-center justify-between md:mt-7 md:block">
                                                <DragHandle
                                                    {...socialDrag.getHandleProps(
                                                        link.id,
                                                        index,
                                                        link.label || link.platform,
                                                    )}
                                                />

                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Delete ${link.label || "link"}`}
                                                    onClick={() => setDeletingSocial(link)}
                                                    className="text-status-error-ink hover:bg-status-error-bg hover:text-status-error-ink md:hidden"
                                                >
                                                    <TrashIcon size={15} aria-hidden="true"/>
                                                </Button>
                                            </div>

                                            <div
                                                className="hidden h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface-page text-ink-primary md:mt-6 md:flex">
                                                <BrandIcon platform={link.platform} size={17}/>
                                            </div>

                                            <Select
                                                label="Platform"
                                                value={link.platform}
                                                options={PLATFORM_OPTIONS}
                                                onChange={(event) => {
                                                    const platform = event.target.value as SocialPlatform;
                                                    const defaultLabel =
                                                        PLATFORM_OPTIONS.find(
                                                            (option) => option.value === platform,
                                                        )?.label ?? link.label;
                                                    handleSocialChange(link.id, {
                                                        platform,
                                                        label: link.label || defaultLabel,
                                                    });
                                                }}
                                            />

                                            <Input
                                                label="Label"
                                                placeholder="GitHub"
                                                value={link.label}
                                                onChange={(event) =>
                                                    handleSocialChange(link.id, {
                                                        label: event.target.value,
                                                    })
                                                }
                                            />

                                            <Input
                                                label="URL"
                                                type="url"
                                                placeholder="https://github.com/username"
                                                value={link.url}
                                                onChange={(event) =>
                                                    handleSocialChange(link.id, {
                                                        url: event.target.value,
                                                    })
                                                }
                                                error={errors.socialLinks?.[link.id]}
                                            />

                                            <div className="hidden items-center md:mt-6 md:flex">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Delete ${link.label || "link"}`}
                                                    onClick={() => setDeletingSocial(link)}
                                                    className="text-status-error-ink hover:bg-status-error-bg hover:text-status-error-ink"
                                                >
                                                    <TrashIcon size={15} aria-hidden="true"/>
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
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
                            <span>Save changes</span>
                        </>
                    )}
                </Button>
            </div>

            <ConfirmDialog
                open={deletingSocial !== null}
                onClose={() => setDeletingSocial(null)}
                onConfirm={confirmDeleteSocial}
                title="Remove social link?"
                description={`This will remove "${deletingSocial?.label || deletingSocial?.platform || "this link"}" from the public footer.`}
                confirmLabel="Remove link"
            />
        </form>
    );
}
