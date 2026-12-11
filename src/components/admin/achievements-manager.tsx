"use client";

import {useCallback, useMemo, useState, type FormEvent} from "react";
import {
    ImagesIcon,
    PencilSimpleIcon,
    PlusIcon,
    TrashIcon,
    TrophyIcon,
} from "@phosphor-icons/react";
import {AdminPageHeader} from "@/components/admin/admin-page-header";
import {
    Badge,
    Button,
    Card,
    CardContent,
    ConfirmDialog,
    DatePicker,
    Dialog,
    DragHandle,
    EmptyState,
    ImageLightbox,
    ImageUploadField,
    Input,
    LogoAvatar,
    ShimmerNativeImage,
    VisibilityToggle,
    useDragReorder,
} from "@/components/ui";
import {
    deleteAchievementAction,
    deleteAchievementMediaAction,
    reorderAchievementMediaAction,
    saveAchievementAction,
    saveAchievementMediaAction,
    toggleAchievementVisibilityAction,
} from "@/lib/actions/admin";
import {cn} from "@/lib/cn";
import {usePendingUploads} from "@/lib/media/use-pending-uploads";
import type {Achievement, AchievementMedia} from "@/types/portfolio";

interface AchievementFormState {
    date: string;
    title: string;
    organization: string;
    organizationLogoUrl: string | null;
    description: string;
    isVisible: boolean;
}

interface AchievementFormErrors {
    date?: string;
    title?: string;
    organization?: string;
}

interface MediaDraftState {
    imageUrl: string | null;
    altText: string;
    caption: string;
}

interface MediaDraftErrors {
    imageUrl?: string;
    altText?: string;
}

const EMPTY_ACHIEVEMENT_FORM: AchievementFormState = {
    date: "",
    title: "",
    organization: "",
    organizationLogoUrl: null,
    description: "",
    isVisible: true,
};

const EMPTY_MEDIA_DRAFT: MediaDraftState = {
    imageUrl: null,
    altText: "",
    caption: "",
};

export function AchievementsManager({
                                        initialAchievements,
                                    }: {
    initialAchievements: Achievement[];
}) {
    const [achievements, setAchievements] =
        useState<Achievement[]>(initialAchievements);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<AchievementFormState>(EMPTY_ACHIEVEMENT_FORM);
    const [errors, setErrors] = useState<AchievementFormErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingAchievement, setDeletingAchievement] =
        useState<Achievement | null>(null);
    const [isDeletingAchievement, setIsDeletingAchievement] = useState(false);

    // Media manager dialog state
    const [mediaTargetId, setMediaTargetId] = useState<string | null>(null);
    const [editingMediaId, setEditingMediaId] = useState<string | null>(null);
    const [mediaDraft, setMediaDraft] =
        useState<MediaDraftState>(EMPTY_MEDIA_DRAFT);
    const [mediaErrors, setMediaErrors] = useState<MediaDraftErrors>({});
    const [mediaSubmitError, setMediaSubmitError] = useState<string | null>(null);
    const [isSavingMedia, setIsSavingMedia] = useState(false);
    const [deletingMedia, setDeletingMedia] = useState<{
        achievementId: string;
        media: AchievementMedia;
    } | null>(null);
    const [isDeletingMedia, setIsDeletingMedia] = useState(false);
    const pendingOrgLogo = usePendingUploads();
    const pendingMediaImage = usePendingUploads();

    // Lightbox preview state
    const [lightboxState, setLightboxState] = useState<{
        achievement: Achievement;
        index: number;
    } | null>(null);

    const sortedAchievements = useMemo(
        () => [...achievements].sort((a, b) => b.date.localeCompare(a.date)),
        [achievements],
    );

    const activeMediaAchievement = useMemo(
        () => achievements.find((item) => item.id === mediaTargetId) ?? null,
        [achievements, mediaTargetId],
    );

    const sortedActiveMedia = useMemo(
        () =>
            activeMediaAchievement
                ? [...activeMediaAchievement.media].sort(
                    (a, b) => a.sortOrder - b.sortOrder,
                )
                : [],
        [activeMediaAchievement],
    );

    const handleReorderMedia = useCallback(
        (reordered: AchievementMedia[]) => {
            if (!mediaTargetId) return;
            const targetId = mediaTargetId;
            setAchievements((prev) =>
                prev.map((achievement) =>
                    achievement.id === targetId
                        ? {
                            ...achievement,
                            media: reordered.map((item, idx) => ({
                                ...item,
                                sortOrder: idx + 1,
                            })),
                        }
                        : achievement,
                ),
            );
            void reorderAchievementMediaAction(
                targetId,
                reordered.map((item) => item.id),
            );
        },
        [mediaTargetId],
    );

    const getMediaId = useCallback((item: AchievementMedia) => item.id, []);

    const mediaDrag = useDragReorder({
        items: sortedActiveMedia,
        getId: getMediaId,
        onReorder: handleReorderMedia,
        dragWholeRow: true,
    });

    function closeAchievementDialog() {
        pendingOrgLogo.discardAll();
        setDialogOpen(false);
    }

    function openCreateDialog() {
        pendingOrgLogo.discardAll();
        setEditingId(null);
        setForm(EMPTY_ACHIEVEMENT_FORM);
        setErrors({});
        setSubmitError(null);
        setDialogOpen(true);
    }

    function openEditDialog(achievement: Achievement) {
        pendingOrgLogo.discardAll();
        setEditingId(achievement.id);
        setForm({
            date: achievement.date,
            title: achievement.title,
            organization: achievement.organization,
            organizationLogoUrl: achievement.organizationLogoUrl,
            description: achievement.description ?? "",
            isVisible: achievement.isVisible,
        });
        setErrors({});
        setSubmitError(null);
        setDialogOpen(true);
    }

    async function handleSaveAchievement(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const nextErrors: AchievementFormErrors = {};
        if (!form.date) nextErrors.date = "Date is required.";
        if (!form.title.trim()) nextErrors.title = "Achievement title is required.";
        if (!form.organization.trim()) {
            nextErrors.organization = "Organization is required.";
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        setIsSaving(true);
        setSubmitError(null);

        try {
            const result = await saveAchievementAction({
                id: editingId,
                date: form.date,
                title: form.title.trim(),
                organization: form.organization.trim(),
                organizationLogoUrl: form.organizationLogoUrl,
                description: form.description.trim() || null,
                isVisible: form.isVisible,
            });

            if (!result.ok) {
                if (result.fieldErrors) {
                    setErrors(result.fieldErrors);
                }
                setSubmitError(result.error);
                return;
            }

            const savedRecord = result.data;
            if (editingId) {
                setAchievements((prev) =>
                    prev.map((item) => (item.id === editingId ? savedRecord : item)),
                );
            } else {
                setAchievements((prev) => [savedRecord, ...prev]);
            }

            pendingOrgLogo.commitSaved(savedRecord.organizationLogoUrl);
            setDialogOpen(false);
        } finally {
            setIsSaving(false);
        }
    }

    async function toggleVisibility(achievement: Achievement, nextVisible: boolean) {
        const previous = achievements;
        setAchievements((prev) =>
            prev.map((item) =>
                item.id === achievement.id ? {...item, isVisible: nextVisible} : item,
            ),
        );

        const result = await toggleAchievementVisibilityAction(
            achievement.id,
            nextVisible,
        );
        if (!result.ok) {
            setAchievements(previous);
        }
    }

    async function confirmDeleteAchievement() {
        if (!deletingAchievement || isDeletingAchievement) return;
        setIsDeletingAchievement(true);
        try {
            const targetId = deletingAchievement.id;
            const result = await deleteAchievementAction(targetId);
            if (result.ok) {
                setAchievements((prev) => prev.filter((item) => item.id !== targetId));
                if (mediaTargetId === targetId) {
                    closeMediaManager();
                }
                setDeletingAchievement(null);
            }
        } finally {
            setIsDeletingAchievement(false);
        }
    }

    // --- Achievement Media Gallery Management (Image-Only, Explicit sortOrder) ---

    function closeMediaManager() {
        pendingMediaImage.discardAll();
        setMediaTargetId(null);
        setEditingMediaId(null);
        setMediaDraft(EMPTY_MEDIA_DRAFT);
        setMediaErrors({});
        setMediaSubmitError(null);
    }

    function openMediaManager(achievementId: string) {
        pendingMediaImage.discardAll();
        setMediaTargetId(achievementId);
        setEditingMediaId(null);
        setMediaDraft(EMPTY_MEDIA_DRAFT);
        setMediaErrors({});
        setMediaSubmitError(null);
    }

    function startEditMedia(mediaItem: AchievementMedia) {
        pendingMediaImage.discardAll();
        setEditingMediaId(mediaItem.id);
        setMediaDraft({
            imageUrl: mediaItem.imageUrl,
            altText: mediaItem.altText,
            caption: mediaItem.caption ?? "",
        });
        setMediaErrors({});
        setMediaSubmitError(null);
    }

    function cancelEditMedia() {
        pendingMediaImage.discardAll();
        setEditingMediaId(null);
        setMediaDraft(EMPTY_MEDIA_DRAFT);
        setMediaErrors({});
        setMediaSubmitError(null);
    }

    async function handleSaveMedia(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!activeMediaAchievement || isSavingMedia) return;

        const nextMediaErrors: MediaDraftErrors = {};
        if (!mediaDraft.imageUrl) {
            nextMediaErrors.imageUrl =
                "Please upload an image file (achievement media is image-only).";
        }
        if (!mediaDraft.altText.trim()) {
            nextMediaErrors.altText =
                "Descriptive alt text is required for accessibility.";
        }

        if (Object.keys(nextMediaErrors).length > 0) {
            setMediaErrors(nextMediaErrors);
            return;
        }

        setIsSavingMedia(true);
        setMediaSubmitError(null);

        try {
            const result = await saveAchievementMediaAction({
                id: editingMediaId,
                achievementId: activeMediaAchievement.id,
                imageUrl: mediaDraft.imageUrl,
                altText: mediaDraft.altText.trim(),
                caption: mediaDraft.caption.trim() || null,
            });

            if (!result.ok) {
                if (result.fieldErrors) {
                    setMediaErrors(result.fieldErrors);
                }
                setMediaSubmitError(result.error);
                return;
            }

            const savedItem = result.data;
            setAchievements((prev) =>
                prev.map((achievement) => {
                    if (achievement.id !== activeMediaAchievement.id) return achievement;
                    if (editingMediaId) {
                        return {
                            ...achievement,
                            media: achievement.media.map((item) =>
                                item.id === editingMediaId ? savedItem : item,
                            ),
                        };
                    }
                    return {
                        ...achievement,
                        media: [...achievement.media, savedItem],
                    };
                }),
            );

            pendingMediaImage.commitSaved(savedItem.imageUrl);
            setEditingMediaId(null);
            setMediaDraft(EMPTY_MEDIA_DRAFT);
            setMediaErrors({});
        } finally {
            setIsSavingMedia(false);
        }
    }

    async function confirmDeleteMedia() {
        if (!deletingMedia || isDeletingMedia) return;
        setIsDeletingMedia(true);
        try {
            const target = deletingMedia;
            const result = await deleteAchievementMediaAction(target.media.id);
            if (result.ok) {
                setAchievements((prev) =>
                    prev.map((achievement) => {
                        if (achievement.id !== target.achievementId) return achievement;
                        const remaining = achievement.media
                            .filter((item) => item.id !== target.media.id)
                            .sort((a, b) => a.sortOrder - b.sortOrder)
                            .map((item, idx) => ({...item, sortOrder: idx + 1}));
                        return {...achievement, media: remaining};
                    }),
                );
                if (editingMediaId === target.media.id) {
                    pendingMediaImage.discardAll();
                    setEditingMediaId(null);
                    setMediaDraft(EMPTY_MEDIA_DRAFT);
                }
                setDeletingMedia(null);
            }
        } finally {
            setIsDeletingMedia(false);
        }
    }

    return (
        <div>
            <AdminPageHeader
                title="Achievements & Media"
                actions={
                    <Button variant="primary" size="sm" onClick={openCreateDialog}>
                        <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                        <span>Add achievement</span>
                    </Button>
                }
            />

            {sortedAchievements.length === 0 ? (
                <EmptyState
                    icon={<TrophyIcon size={20}/>}
                    title="No achievements yet"
                    description="Add awards, hackathon placements, and image galleries."
                    action={
                        <Button variant="primary" size="sm" onClick={openCreateDialog}>
                            <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                            <span>Add achievement</span>
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3">
                    {sortedAchievements.map((achievement) => {
                        const orderedMedia = [...achievement.media].sort(
                            (a, b) => a.sortOrder - b.sortOrder,
                        );

                        return (
                            <Card
                                key={achievement.id}
                                className={cn(
                                    !achievement.isVisible &&
                                    "border-dashed opacity-75 transition-opacity hover:opacity-100",
                                )}
                            >
                                <CardContent className="space-y-4">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="flex min-w-0 items-start gap-3.5">
                      <span
                          className="mt-0.5 inline-flex h-8 w-14 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface-elevated text-xs font-semibold tabular-nums text-ink-secondary">
                        {achievement.year}
                      </span>

                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h2 className="text-sm font-bold text-ink-primary">
                                                        {achievement.title}
                                                    </h2>
                                                    {!achievement.isVisible && <Badge>Hidden</Badge>}
                                                </div>

                                                <div
                                                    className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                                                    <LogoAvatar
                                                        src={achievement.organizationLogoUrl}
                                                        alt={`${achievement.organization} logo`}
                                                        fallbackLabel={achievement.organization}
                                                        size="xs"
                                                        variant="minimal"
                                                    />
                                                    <span className="font-medium">
                            {achievement.organization}
                          </span>
                                                    {achievement.description && (
                                                        <>
                              <span aria-hidden="true" className="text-ink-muted">
                                ·
                              </span>
                                                            <span className="text-ink-muted">
                                {achievement.description}
                              </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div
                                            className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-start">
                                            <VisibilityToggle
                                                visible={achievement.isVisible}
                                                onChange={(visible) =>
                                                    toggleVisibility(achievement, visible)
                                                }
                                                itemName={achievement.title}
                                            />

                                            <Button
                                                variant="outline"
                                                size="xs"
                                                onClick={() => openMediaManager(achievement.id)}
                                            >
                                                <ImagesIcon size={13} aria-hidden="true"/>
                                                <span>Media</span>
                                            </Button>

                                            <Button
                                                variant="outline"
                                                size="xs"
                                                onClick={() => openEditDialog(achievement)}
                                            >
                                                <PencilSimpleIcon size={13} aria-hidden="true"/>
                                                <span>Edit</span>
                                            </Button>

                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Delete ${achievement.title}`}
                                                onClick={() => setDeletingAchievement(achievement)}
                                                className="h-7 w-7 text-status-error-ink hover:bg-status-error-bg hover:text-status-error-ink"
                                            >
                                                <TrashIcon size={14} aria-hidden="true"/>
                                            </Button>
                                        </div>
                                    </div>

                                    {orderedMedia.length > 0 && (
                                        <div
                                            className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                                            {orderedMedia.map((media, idx) => (
                                                <button
                                                    key={media.id}
                                                    type="button"
                                                    onClick={() =>
                                                        setLightboxState({achievement, index: idx})
                                                    }
                                                    aria-label={`Preview ${media.altText}`}
                                                    className="relative h-12 w-16 overflow-hidden rounded-[var(--radius-md)] border border-border-default bg-surface-subtle transition-colors hover:border-border-strong cursor-pointer"
                                                >
                                                    <ShimmerNativeImage
                                                        src={media.imageUrl}
                                                        alt={media.altText}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Create / Edit Achievement Dialog */}
            <Dialog
                open={dialogOpen}
                onClose={closeAchievementDialog}
                title={editingId ? "Edit achievement" : "Add achievement"}
                footer={
                    <>
                        {submitError && (
                            <p role="alert" className="mr-auto text-xs text-status-error-ink">
                                {submitError}
                            </p>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={isSaving}
                            onClick={closeAchievementDialog}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            form="achievement-editor-form"
                            variant="primary"
                            size="sm"
                            isLoading={isSaving}
                        >
                            {isSaving
                                ? "Saving..."
                                : editingId
                                    ? "Save changes"
                                    : "Create achievement"}
                        </Button>
                    </>
                }
            >
                <form
                    id="achievement-editor-form"
                    onSubmit={handleSaveAchievement}
                    noValidate
                    className="space-y-4"
                >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="Achievement title"
                            required
                            placeholder="1st Position · ForkThis"
                            value={form.title}
                            onChange={(event) => {
                                setForm((prev) => ({...prev, title: event.target.value}));
                                setErrors((prev) => ({...prev, title: undefined}));
                            }}
                            error={errors.title}
                        />
                        <DatePicker
                            label="Achievement date"
                            required
                            value={form.date}
                            onChange={(value) => {
                                setForm((prev) => ({...prev, date: value}));
                                setErrors((prev) => ({...prev, date: undefined}));
                            }}
                            error={errors.date}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="Organization"
                            required
                            placeholder="Computer Society of India"
                            value={form.organization}
                            onChange={(event) => {
                                setForm((prev) => ({
                                    ...prev,
                                    organization: event.target.value,
                                }));
                                setErrors((prev) => ({...prev, organization: undefined}));
                            }}
                            error={errors.organization}
                        />
                        <Input
                            label="Subtitle / description"
                            placeholder="VIT Student Chapter"
                            value={form.description}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    description: event.target.value,
                                }))
                            }
                        />
                    </div>

                    <div className="rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated p-3.5">
                        <VisibilityToggle
                            visible={form.isVisible}
                            onChange={(visible) =>
                                setForm((prev) => ({...prev, isVisible: visible}))
                            }
                            label="Visible on public portfolio"
                        />
                    </div>

                    <ImageUploadField
                        label="Organization logo"
                        uploadCategory="organization-logos"
                        value={form.organizationLogoUrl}
                        onChange={(url) =>
                            setForm((prev) => ({...prev, organizationLogoUrl: url}))
                        }
                        pendingUploads={pendingOrgLogo}
                        aspectClassName="h-16 w-16"
                        previewObjectFit="contain"
                    />
                </form>
            </Dialog>

            {/* Achievement Media Gallery Dialog */}
            <Dialog
                open={activeMediaAchievement !== null}
                onClose={closeMediaManager}
                title={
                    activeMediaAchievement
                        ? `Media Gallery — ${activeMediaAchievement.title}`
                        : "Media Gallery"
                }
                description="Image-only gallery. Add, replace, caption, remove, or reorder images."
                size="xl"
            >
                {activeMediaAchievement && (
                    <div className="space-y-6">
                        {/* Add / Replace media form */}
                        <form
                            onSubmit={handleSaveMedia}
                            noValidate
                            className="space-y-4 rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated p-4"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider">
                                    {editingMediaId ? "Edit / Replace Image" : "Add New Image"}
                                </h3>
                                {editingMediaId && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        onClick={cancelEditMedia}
                                    >
                                        Cancel edit
                                    </Button>
                                )}
                            </div>

                            <ImageUploadField
                                key={`${mediaTargetId ?? "none"}:${editingMediaId ?? "new"}`}
                                label="Image"
                                uploadCategory="achievements"
                                required
                                value={mediaDraft.imageUrl}
                                onChange={(url) => {
                                    setMediaDraft((prev) => ({...prev, imageUrl: url}));
                                    setMediaErrors((prev) => ({...prev, imageUrl: undefined}));
                                }}
                                pendingUploads={pendingMediaImage}
                                error={mediaErrors.imageUrl}
                                allowRemove={false}
                                aspectClassName="h-24 w-32"
                            />

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Input
                                    label="Alt text"
                                    required
                                    placeholder="Certificate or award ceremony photograph"
                                    value={mediaDraft.altText}
                                    onChange={(event) => {
                                        setMediaDraft((prev) => ({
                                            ...prev,
                                            altText: event.target.value,
                                        }));
                                        setMediaErrors((prev) => ({...prev, altText: undefined}));
                                    }}
                                    error={mediaErrors.altText}
                                />
                                <Input
                                    label="Caption"
                                    placeholder="Displayed in the public lightbox viewer"
                                    value={mediaDraft.caption}
                                    onChange={(event) =>
                                        setMediaDraft((prev) => ({
                                            ...prev,
                                            caption: event.target.value,
                                        }))
                                    }
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3">
                                {mediaSubmitError && (
                                    <p role="alert" className="text-xs text-status-error-ink">
                                        {mediaSubmitError}
                                    </p>
                                )}
                                <Button
                                    type="submit"
                                    variant="primary"
                                    size="sm"
                                    isLoading={isSavingMedia}
                                >
                                    {isSavingMedia
                                        ? "Saving..."
                                        : editingMediaId
                                            ? "Update media item"
                                            : "Add image to gallery"}
                                </Button>
                            </div>
                        </form>

                        {/* Ordered media items */}
                        <div className="space-y-2.5">
                            <h3 className="text-xs font-bold text-ink-primary uppercase tracking-wider">
                                Gallery Order ({activeMediaAchievement.media.length})
                            </h3>

                            {sortedActiveMedia.length === 0 ? (
                                <p className="rounded-[var(--radius-lg)] border border-dashed border-border-default p-6 text-center text-xs text-ink-muted">
                                    No images attached to this achievement yet.
                                </p>
                            ) : (
                                <div className="space-y-2" {...mediaDrag.containerProps}>
                                    {sortedActiveMedia.map((item, idx) => {
                                        const {
                                            isDragging,
                                            indicatorPosition,
                                            ...itemProps
                                        } = mediaDrag.getItemProps(item.id);

                                        return (
                                            <div
                                                key={item.id}
                                                {...itemProps}
                                                className={cn(
                                                    "relative flex flex-col gap-3 rounded-[var(--radius-lg)] border bg-surface-page p-3 transition-all sm:flex-row sm:items-center sm:justify-between",
                                                    isDragging
                                                        ? "border-border-strong opacity-50"
                                                        : "border-border-subtle hover:border-border-default",
                                                )}
                                            >
                                                {indicatorPosition === "before" && (
                                                    <div
                                                        aria-hidden="true"
                                                        className="pointer-events-none absolute -top-1.5 right-2 left-2 h-0.5 rounded-full bg-ink-primary"
                                                    />
                                                )}
                                                {indicatorPosition === "after" && (
                                                    <div
                                                        aria-hidden="true"
                                                        className="pointer-events-none absolute right-2 -bottom-1.5 left-2 h-0.5 rounded-full bg-ink-primary"
                                                    />
                                                )}

                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <DragHandle
                                                        {...mediaDrag.getHandleProps(
                                                            item.id,
                                                            idx,
                                                            item.altText,
                                                        )}
                                                    />
                                                    <span
                                                        className="text-[11px] font-semibold tabular-nums text-ink-muted">
                            #{idx + 1}
                          </span>
                                                    <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-border-subtle bg-surface-subtle">
                                                        <ShimmerNativeImage
                                                            src={item.imageUrl}
                                                            alt={item.altText}
                                                            draggable={false}
                                                            className="h-full w-full object-cover"
                                                        />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-xs font-medium text-ink-primary">
                                                            {item.altText}
                                                        </p>
                                                        {item.caption && (
                                                            <p className="truncate text-[11px] text-ink-muted">
                                                                {item.caption}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div
                                                    className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                                                    <Button
                                                        variant="outline"
                                                        size="xs"
                                                        onClick={() => startEditMedia(item)}
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label={`Remove ${item.altText}`}
                                                        onClick={() =>
                                                            setDeletingMedia({
                                                                achievementId: activeMediaAchievement.id,
                                                                media: item,
                                                            })
                                                        }
                                                        className="h-7 w-7 text-status-error-ink hover:bg-status-error-bg hover:text-status-error-ink"
                                                    >
                                                        <TrashIcon size={14} aria-hidden="true"/>
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </Dialog>

            <ConfirmDialog
                open={deletingAchievement !== null}
                onClose={() => setDeletingAchievement(null)}
                onConfirm={confirmDeleteAchievement}
                isLoading={isDeletingAchievement}
                title="Delete achievement?"
                description={`Deleting "${deletingAchievement?.title}" will also remove its ${deletingAchievement?.media.length ?? 0} associated gallery image(s).`}
                confirmLabel="Delete achievement"
            />

            <ConfirmDialog
                open={deletingMedia !== null}
                onClose={() => setDeletingMedia(null)}
                onConfirm={confirmDeleteMedia}
                isLoading={isDeletingMedia}
                title="Remove gallery image?"
                description="This image will be removed from the achievement gallery."
                confirmLabel="Remove image"
            />

            {lightboxState && (
                <ImageLightbox
                    items={[...lightboxState.achievement.media]
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((item) => ({
                            id: item.id,
                            src: item.imageUrl,
                            alt: item.altText,
                            caption: item.caption,
                        }))}
                    activeIndex={lightboxState.index}
                    onClose={() => setLightboxState(null)}
                    onIndexChange={(nextIndex) =>
                        setLightboxState((prev) =>
                            prev ? {...prev, index: nextIndex} : null,
                        )
                    }
                    dialogLabel={`${lightboxState.achievement.title} media preview`}
                />
            )}
        </div>
    );
}
