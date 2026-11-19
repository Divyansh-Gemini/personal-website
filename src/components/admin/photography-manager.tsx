"use client";

import {useState, type FormEvent} from "react";
import {
    CameraIcon,
    HeartIcon,
    PencilSimpleIcon,
    PlusIcon,
    TrashIcon,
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
    EmptyState,
    ImageUploadField,
    Input,
    Switch,
    Textarea,
    VisibilityToggle,
} from "@/components/ui";
import {cn} from "@/lib/cn";
import {formatCaptureDate} from "@/lib/formatters";
import type {Photo} from "@/types/portfolio";

interface PhotoFormState {
    title: string;
    imageUrl: string | null;
    description: string;
    location: string;
    captureDate: string;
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
}

const EMPTY_FORM: PhotoFormState = {
    title: "",
    imageUrl: null,
    description: "",
    location: "",
    captureDate: "",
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
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<PhotoFormState>(EMPTY_FORM);
    const [errors, setErrors] = useState<PhotoFormErrors>({});
    const [deletingPhoto, setDeletingPhoto] = useState<Photo | null>(null);

    function openCreateDialog() {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setErrors({});
        setDialogOpen(true);
    }

    function openEditDialog(photo: Photo) {
        setEditingId(photo.id);
        setForm({
            title: photo.title,
            imageUrl: photo.imageUrl,
            description: photo.description ?? "",
            location: photo.location ?? "",
            captureDate: photo.captureDate ?? "",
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
        setDialogOpen(true);
    }

    function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!form.imageUrl) {
            setErrors({imageUrl: "Please upload a photograph before saving."});
            return;
        }

        const existing = editingId
            ? photos.find((item) => item.id === editingId)
            : null;

        const record: Photo = {
            id: editingId ?? `photo-${Date.now()}`,
            title: form.title.trim() || "Untitled photograph",
            imageUrl: form.imageUrl,
            thumbnailUrl: form.imageUrl,
            width: existing?.width ?? 1200,
            height: existing?.height ?? 900,
            description: form.description.trim() || null,
            location: form.location.trim() || null,
            captureDate: form.captureDate || null,
            camera: form.camera.trim() || null,
            lens: form.lens.trim() || null,
            focalLength: form.focalLength.trim() || null,
            aperture: form.aperture.trim() || null,
            shutterSpeed: form.shutterSpeed.trim() || null,
            iso: form.iso.trim() || null,
            isVisible: form.isVisible,
            isFeatured: form.isFeatured,
        };

        if (editingId) {
            setPhotos((prev) =>
                prev.map((item) => (item.id === editingId ? record : item)),
            );
        } else {
            setPhotos((prev) => [record, ...prev]);
        }

        setDialogOpen(false);
    }

    function togglePhotoFlag(
        photo: Photo,
        field: "isVisible" | "isFeatured",
        value: boolean,
    ) {
        setPhotos((prev) =>
            prev.map((item) =>
                item.id === photo.id ? {...item, [field]: value} : item,
            ),
        );
    }

    function confirmDelete() {
        if (!deletingPhoto) return;
        setPhotos((prev) => prev.filter((item) => item.id !== deletingPhoto.id));
        setDeletingPhoto(null);
    }

    return (
        <div>
            <AdminPageHeader
                title="Photography"
                actions={
                    <Button variant="primary" size="sm" onClick={openCreateDialog}>
                        <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                        <span>Upload photograph</span>
                    </Button>
                }
            />

            {photos.length === 0 ? (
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
                    {photos.map((photo) => {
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
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={photo.thumbnailUrl ?? photo.imageUrl}
                                        alt={photo.title}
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
                onClose={() => setDialogOpen(false)}
                title={editingId ? "Edit photograph" : "Upload photograph"}
                size="lg"
                footer={
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDialogOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            form="photo-editor-form"
                            variant="primary"
                            size="sm"
                        >
                            {editingId ? "Save changes" : "Save photograph"}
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
                        required
                        value={form.imageUrl}
                        onChange={(url) => {
                            setForm((prev) => ({...prev, imageUrl: url}));
                            setErrors((prev) => ({...prev, imageUrl: undefined}));
                        }}
                        error={errors.imageUrl}
                        allowRemove={false}
                        aspectClassName="h-28 w-40"
                    />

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
                                setForm((prev) => ({...prev, location: event.target.value}))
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
                        <DatePicker
                            label="Capture date"
                            value={form.captureDate}
                            onChange={(value) =>
                                setForm((prev) => ({
                                    ...prev,
                                    captureDate: value,
                                }))
                            }
                        />
                        <Input
                            label="Camera"
                            placeholder="Sony Alpha A6400"
                            value={form.camera}
                            onChange={(event) =>
                                setForm((prev) => ({...prev, camera: event.target.value}))
                            }
                        />
                        <Input
                            label="Lens"
                            placeholder="Sigma 18-50mm f/2.8"
                            value={form.lens}
                            onChange={(event) =>
                                setForm((prev) => ({...prev, lens: event.target.value}))
                            }
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <Input
                            label="Focal length"
                            placeholder="35mm"
                            value={form.focalLength}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    focalLength: event.target.value,
                                }))
                            }
                        />
                        <Input
                            label="Aperture"
                            placeholder="f/2.8"
                            value={form.aperture}
                            onChange={(event) =>
                                setForm((prev) => ({...prev, aperture: event.target.value}))
                            }
                        />
                        <Input
                            label="Shutter speed"
                            placeholder="1/800s"
                            value={form.shutterSpeed}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    shutterSpeed: event.target.value,
                                }))
                            }
                        />
                        <Input
                            label="ISO"
                            placeholder="100"
                            value={form.iso}
                            onChange={(event) =>
                                setForm((prev) => ({...prev, iso: event.target.value}))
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
                title="Delete photograph?"
                description={`Are you sure you want to permanently delete "${deletingPhoto?.title}"?`}
                confirmLabel="Delete photograph"
            />
        </div>
    );
}
