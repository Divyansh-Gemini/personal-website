"use client";

import {useEffect, useMemo, useRef, useState, type FormEvent} from "react";
import {
    CameraIcon,
    HeartIcon,
    InfoIcon,
    PencilSimpleIcon,
    PlusIcon,
    TrashIcon,
} from "@phosphor-icons/react";
import {AdminPageHeader} from "@/components/admin/admin-page-header";
import {PhotoSortDropdown} from "@/components/portfolio/photo-sort-dropdown";
import {
    Badge,
    Button,
    Card,
    CardContent,
    ConfirmDialog,
    Dialog,
    EmptyState,
    ImageUploadField,
    Input,
    PartialDatePicker,
    ShimmerNativeImage,
    Switch,
    Textarea,
    VisibilityToggle,
    type UploadedImageMeta,
} from "@/components/ui";
import {
    deletePhotoAction,
    savePhotoAction,
    togglePhotoFlagAction,
} from "@/lib/actions/admin";
import {cn} from "@/lib/cn";
import {
    formatCaptureDate,
    sortPhotosByCaptureDate,
} from "@/lib/formatters";
import {
    ADMIN_PHOTO_SORT_STORAGE_KEY,
    usePhotoSortOrder,
} from "@/lib/photography-sort-store";
import {
    PHOTO_METADATA_FIELDS,
    type EditablePhotoMetadataField,
} from "@/lib/media/types";
import {usePendingUploads} from "@/lib/media/use-pending-uploads";
import type {Photo} from "@/types/portfolio";

interface PhotoFormState {
    title: string;
    imageUrl: string | null;
    width: number;
    height: number;
    description: string;
    location: string;
    captureDate: string;
    captureTime: string | null;
    camera: string;
    lens: string;
    focalLength: string;
    aperture: string;
    shutterSpeed: string;
    iso: string;
    isVisible: boolean;
    isFeatured: boolean;
}

interface PhotoFormErrors {
    imageUrl?: string;
    captureDate?: string;
}

const EMPTY_FORM: PhotoFormState = {
    title: "",
    imageUrl: null,
    width: 1200,
    height: 900,
    description: "",
    location: "",
    captureDate: "",
    captureTime: null,
    camera: "",
    lens: "",
    focalLength: "",
    aperture: "",
    shutterSpeed: "",
    iso: "",
    isVisible: true,
    isFeatured: false,
};

export function PhotographyManager({
                                       initialPhotos,
                                   }: {
    initialPhotos: Photo[];
}) {
    const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
    const [sortOrder, setSortOrder] = usePhotoSortOrder(
        ADMIN_PHOTO_SORT_STORAGE_KEY,
    );
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<PhotoFormState>(EMPTY_FORM);
    const [errors, setErrors] = useState<PhotoFormErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingPhoto, setDeletingPhoto] = useState<Photo | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [autoFillNotice, setAutoFillNotice] = useState<string | null>(null);
    const latestFormRef = useRef<PhotoFormState>(form);
    const autoFilledFieldsRef = useRef<Set<EditablePhotoMetadataField>>(
        new Set(),
    );
    const pendingPhoto = usePendingUploads();

    const sortedPhotos = useMemo(
        () => sortPhotosByCaptureDate(photos, sortOrder),
        [photos, sortOrder],
    );

    useEffect(() => {
        latestFormRef.current = form;
    }, [form]);

    function closeDialog() {
        pendingPhoto.discardAll();
        autoFilledFieldsRef.current.clear();
        setAutoFillNotice(null);
        setDialogOpen(false);
    }

    function openCreateDialog() {
        pendingPhoto.discardAll();
        autoFilledFieldsRef.current.clear();
        setAutoFillNotice(null);
        setEditingId(null);
        setForm(EMPTY_FORM);
        setErrors({});
        setSubmitError(null);
        setDialogOpen(true);
    }

    function openEditDialog(photo: Photo) {
        pendingPhoto.discardAll();
        autoFilledFieldsRef.current.clear();
        setAutoFillNotice(null);
        setEditingId(photo.id);
        setForm({
            title: photo.title,
            imageUrl: photo.imageUrl,
            width: photo.width,
            height: photo.height,
            description: photo.description ?? "",
            location: photo.location ?? "",
            captureDate: photo.captureDate ?? "",
            captureTime: photo.captureTime ?? null,
            camera: photo.camera ?? "",
            lens: photo.lens ?? "",
            focalLength: photo.focalLength ?? "",
            aperture: photo.aperture ?? "",
            shutterSpeed: photo.shutterSpeed ?? "",
            iso: photo.iso ?? "",
            isVisible: photo.isVisible,
            isFeatured: photo.isFeatured,
        });
        setErrors({});
        setSubmitError(null);
        setDialogOpen(true);
    }

    function updateMetadataField(
        field: EditablePhotoMetadataField,
        value: string,
    ) {
        autoFilledFieldsRef.current.delete(field);
        setForm((prev) => ({
            ...prev,
            [field]: value,
            ...(field === "captureDate" ? {captureTime: null} : {}),
        }));
        if (field === "captureDate") {
            setErrors((prev) => ({...prev, captureDate: undefined}));
        }
    }

    function handleUploadComplete(meta: UploadedImageMeta) {
        const exif = meta.exif;
        const current = latestFormRef.current;
        const patch: Partial<PhotoFormState> = {
            width: meta.width,
            height: meta.height,
            captureTime: null,
        };
        let filledCount = 0;

        if (exif) {
            for (const field of PHOTO_METADATA_FIELDS) {
                const extracted = exif[field];
                const isCurrentlyEmpty = !current[field].trim();
                const wasAutoFilled = autoFilledFieldsRef.current.has(field);

                if (extracted && (isCurrentlyEmpty || wasAutoFilled)) {
                    patch[field] = extracted;
                    autoFilledFieldsRef.current.add(field);
                    filledCount += 1;
                } else if (!extracted && wasAutoFilled) {
                    patch[field] = "";
                    autoFilledFieldsRef.current.delete(field);
                }
            }

            const effectiveCaptureDate = (
                patch.captureDate ?? current.captureDate
            ).trim();
            if (
                exif.captureDate &&
                exif.captureTime &&
                effectiveCaptureDate === exif.captureDate
            ) {
                patch.captureTime = exif.captureTime;
            }
        }

        setForm((prev) => ({...prev, ...patch}));

        if (patch.captureDate) {
            setErrors((prev) => ({...prev, captureDate: undefined}));
        }

        setAutoFillNotice(
            filledCount > 0
                ? `Auto-filled ${filledCount} ${filledCount === 1 ? "detail" : "details"} from image metadata.`
                : null,
        );
    }

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        if (!form.imageUrl) {
            setErrors({imageUrl: "Please upload a photograph before saving."});
            return;
        }

        setIsSaving(true);
        setSubmitError(null);

        try {
            const result = await savePhotoAction({
                id: editingId,
                title: form.title.trim() || "Untitled photograph",
                imageUrl: form.imageUrl,
                width: form.width,
                height: form.height,
                description: form.description.trim() || null,
                location: form.location.trim() || null,
                captureDate: form.captureDate || null,
                captureTime: form.captureTime,
                camera: form.camera.trim() || null,
                lens: form.lens.trim() || null,
                focalLength: form.focalLength.trim() || null,
                aperture: form.aperture.trim() || null,
                shutterSpeed: form.shutterSpeed.trim() || null,
                iso: form.iso.trim() || null,
                isVisible: form.isVisible,
                isFeatured: form.isFeatured,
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
                setPhotos((prev) =>
                    prev.map((item) => (item.id === editingId ? savedRecord : item)),
                );
            } else {
                setPhotos((prev) => [savedRecord, ...prev]);
            }

            pendingPhoto.commitSaved(savedRecord.imageUrl);
            setDialogOpen(false);
        } finally {
            setIsSaving(false);
        }
    }

    async function togglePhotoFlag(
        photo: Photo,
        field: "isVisible" | "isFeatured",
        value: boolean,
    ) {
        const previous = photos;
        setPhotos((prev) =>
            prev.map((item) =>
                item.id === photo.id ? {...item, [field]: value} : item,
            ),
        );

        const result = await togglePhotoFlagAction(photo.id, field, value);
        if (!result.ok) {
            setPhotos(previous);
        }
    }

    async function confirmDelete() {
        if (!deletingPhoto || isDeleting) return;
        setIsDeleting(true);
        try {
            const targetId = deletingPhoto.id;
            const result = await deletePhotoAction(targetId);
            if (result.ok) {
                setPhotos((prev) => prev.filter((item) => item.id !== targetId));
                setDeletingPhoto(null);
            }
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div>
            <AdminPageHeader
                title="Photography"
                actions={
                    <>
                        {photos.length > 0 && (
                            <PhotoSortDropdown
                                value={sortOrder}
                                onChange={setSortOrder}
                                align="left"
                                menuClassName="sm:right-0 sm:left-auto"
                            />
                        )}
                        <Button variant="primary" size="sm" onClick={openCreateDialog}>
                            <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                            <span>Upload photograph</span>
                        </Button>
                    </>
                }
            />

            {sortedPhotos.length === 0 ? (
                <EmptyState
                    icon={<CameraIcon size={20}/>}
                    title="No photographs uploaded yet"
                    description="Upload photographs and optionally add camera EXIF details."
                    action={
                        <Button variant="primary" size="sm" onClick={openCreateDialog}>
                            <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                            <span>Upload photograph</span>
                        </Button>
                    }
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {sortedPhotos.map((photo) => {
                        const exifSummary = [
                            photo.focalLength,
                            photo.aperture,
                            photo.shutterSpeed,
                            photo.iso ? `ISO ${photo.iso}` : null,
                        ]
                            .filter(Boolean)
                            .join(" · ");

                        return (
                            <Card
                                key={photo.id}
                                className={cn(
                                    "flex flex-col overflow-hidden",
                                    !photo.isVisible &&
                                    "border-dashed opacity-75 transition-opacity hover:opacity-100",
                                )}
                            >
                                <div
                                    className="relative aspect-[4/3] w-full overflow-hidden border-b border-border-subtle bg-surface-photo-card">
                                    <ShimmerNativeImage
                                        src={photo.thumbnailUrl ?? photo.imageUrl}
                                        alt={photo.title}
                                        shimmerTone="dark"
                                        className="h-full w-full object-cover"
                                    />

                                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                                        {!photo.isVisible ? (
                                            <Badge>Hidden</Badge>
                                        ) : photo.isFeatured ? (
                                            <Badge variant="success">
                                                <HeartIcon size={11} weight="fill" aria-hidden="true"/>
                                                <span>Featured</span>
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="bg-surface-page/90">
                                                Visible
                                            </Badge>
                                        )}
                                    </div>

                                    <div
                                        aria-label={`${photo.likesCount} ${photo.likesCount === 1 ? "like" : "likes"}`}
                                        className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-[var(--radius-full)] bg-black/65 px-2 py-0.5 text-[11px] font-medium tabular-nums text-white backdrop-blur-xs"
                                    >
                                        <HeartIcon
                                            size={11}
                                            weight="fill"
                                            aria-hidden="true"
                                            className="text-status-error-solid"
                                        />
                                        <span>{photo.likesCount}</span>
                                    </div>
                                </div>

                                <CardContent className="flex flex-1 flex-col gap-2.5 p-4">
                                    <div>
                                        <h2 className="truncate font-photography text-xl text-ink-primary">
                                            {photo.title}
                                        </h2>
                                        <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                                            {[
                                                photo.location,
                                                photo.captureDate
                                                    ? formatCaptureDate(photo.captureDate)
                                                    : null,
                                            ]
                                                .filter(Boolean)
                                                .join(" · ") || "No location or capture date"}
                                        </p>
                                    </div>

                                    {exifSummary && (
                                        <p className="truncate text-[11px] text-ink-secondary">
                                            {exifSummary}
                                        </p>
                                    )}

                                    <div
                                        className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                                        <div className="flex items-center gap-1">
                                            <VisibilityToggle
                                                visible={photo.isVisible}
                                                onChange={(visible) =>
                                                    togglePhotoFlag(photo, "isVisible", visible)
                                                }
                                                itemName={photo.title}
                                            />

                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label={
                                                    photo.isFeatured
                                                        ? `Remove ${photo.title} from featured`
                                                        : `Feature ${photo.title} on homepage`
                                                }
                                                aria-pressed={photo.isFeatured}
                                                title={photo.isFeatured ? "Featured" : "Not featured"}
                                                onClick={() =>
                                                    togglePhotoFlag(
                                                        photo,
                                                        "isFeatured",
                                                        !photo.isFeatured,
                                                    )
                                                }
                                                className={
                                                    photo.isFeatured
                                                        ? "h-7 w-7 text-status-error-solid hover:bg-status-error-bg hover:text-status-error-solid"
                                                        : "h-7 w-7 text-ink-muted"
                                                }
                                            >
                                                <HeartIcon
                                                    size={15}
                                                    weight={photo.isFeatured ? "fill" : "regular"}
                                                    aria-hidden="true"
                                                />
                                            </Button>
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            <Button
                                                variant="outline"
                                                size="xs"
                                                onClick={() => openEditDialog(photo)}
                                            >
                                                <PencilSimpleIcon size={13} aria-hidden="true"/>
                                                <span>Edit</span>
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`Delete ${photo.title}`}
                                                onClick={() => setDeletingPhoto(photo)}
                                                className="h-7 w-7 text-status-error-ink hover:bg-status-error-bg hover:text-status-error-ink"
                                            >
                                                <TrashIcon size={14} aria-hidden="true"/>
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            <Dialog
                open={dialogOpen}
                onClose={closeDialog}
                title={editingId ? "Edit photograph" : "Upload photograph"}
                size="lg"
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
                            onClick={closeDialog}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            form="photo-editor-form"
                            variant="primary"
                            size="sm"
                            isLoading={isSaving}
                        >
                            {isSaving
                                ? "Saving..."
                                : editingId
                                    ? "Save changes"
                                    : "Save photograph"}
                        </Button>
                    </>
                }
            >
                <form
                    id="photo-editor-form"
                    onSubmit={handleSave}
                    noValidate
                    className="space-y-4"
                >
                    <ImageUploadField
                        label="Photograph"
                        uploadCategory="photography"
                        required
                        value={form.imageUrl}
                        onChange={(url) => {
                            setForm((prev) => ({...prev, imageUrl: url}));
                            setErrors((prev) => ({...prev, imageUrl: undefined}));
                        }}
                        onUploadComplete={handleUploadComplete}
                        pendingUploads={pendingPhoto}
                        error={errors.imageUrl}
                        allowRemove={false}
                        aspectClassName="h-28 w-40"
                    />

                    {autoFillNotice && (
                        <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-secondary">
                            <InfoIcon size={13} aria-hidden="true" className="shrink-0 text-ink-muted"/>
                            <span>{autoFillNotice}</span>
                        </p>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="Title"
                            placeholder="Evening Calm at Humayun's Tomb"
                            value={form.title}
                            onChange={(event) =>
                                setForm((prev) => ({...prev, title: event.target.value}))
                            }
                        />
                        <Input
                            label="Location"
                            placeholder="New Delhi, India"
                            value={form.location}
                            onChange={(event) =>
                                updateMetadataField("location", event.target.value)
                            }
                        />
                    </div>

                    <Textarea
                        label="Description"
                        rows={2}
                        placeholder="Short story or context behind the frame..."
                        value={form.description}
                        onChange={(event) =>
                            setForm((prev) => ({...prev, description: event.target.value}))
                        }
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <PartialDatePicker
                            label="Capture date"
                            value={form.captureDate}
                            onChange={(value) =>
                                updateMetadataField("captureDate", value)
                            }
                            error={errors.captureDate}
                        />
                        <Input
                            label="Camera"
                            placeholder="Sony Alpha A6400"
                            value={form.camera}
                            onChange={(event) =>
                                updateMetadataField("camera", event.target.value)
                            }
                        />
                        <Input
                            label="Lens"
                            placeholder="Sigma 18-50mm f/2.8"
                            value={form.lens}
                            onChange={(event) =>
                                updateMetadataField("lens", event.target.value)
                            }
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <Input
                            label="Focal length"
                            placeholder="35mm"
                            value={form.focalLength}
                            onChange={(event) =>
                                updateMetadataField("focalLength", event.target.value)
                            }
                        />
                        <Input
                            label="Aperture"
                            placeholder="f/2.8"
                            value={form.aperture}
                            onChange={(event) =>
                                updateMetadataField("aperture", event.target.value)
                            }
                        />
                        <Input
                            label="Shutter speed"
                            placeholder="1/800s"
                            value={form.shutterSpeed}
                            onChange={(event) =>
                                updateMetadataField("shutterSpeed", event.target.value)
                            }
                        />
                        <Input
                            label="ISO"
                            placeholder="100"
                            value={form.iso}
                            onChange={(event) =>
                                updateMetadataField("iso", event.target.value)
                            }
                        />
                    </div>

                    <div
                        className="space-y-3 rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated p-3.5">
                        <VisibilityToggle
                            visible={form.isVisible}
                            onChange={(visible) =>
                                setForm((prev) => ({...prev, isVisible: visible}))
                            }
                            label="Visible publicly"
                            description="Appears on the /photography gallery page."
                        />
                        <Switch
                            checked={form.isFeatured}
                            onCheckedChange={(checked) =>
                                setForm((prev) => ({...prev, isFeatured: checked}))
                            }
                            label="Featured on homepage"
                            description="Appears inside the homepage #photography section when visible."
                        />
                    </div>
                </form>
            </Dialog>

            <ConfirmDialog
                open={deletingPhoto !== null}
                onClose={() => setDeletingPhoto(null)}
                onConfirm={confirmDelete}
                isLoading={isDeleting}
                title="Delete photograph?"
                description={`Are you sure you want to permanently delete "${deletingPhoto?.title}"?`}
                confirmLabel="Delete photograph"
            />
        </div>
    );
}
