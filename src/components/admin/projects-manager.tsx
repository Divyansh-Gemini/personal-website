"use client";

import {useCallback, useMemo, useState, type FormEvent, type KeyboardEvent} from "react";
import {
    ArrowUpRightIcon,
    FolderSimpleIcon,
    HeartIcon,
    PencilSimpleIcon,
    PlusIcon,
    TrashIcon,
    XIcon,
} from "@phosphor-icons/react";
import {AdminPageHeader} from "@/components/admin/admin-page-header";
import {
    Alert,
    Badge,
    Button,
    Card,
    CardContent,
    ConfirmDialog,
    Dialog,
    DragHandle,
    EmptyState,
    ImageUploadField,
    Input,
    ShimmerNativeImage,
    Switch,
    Textarea,
    VisibilityToggle,
    useDragReorder,
} from "@/components/ui";
import {
    deleteProjectAction,
    reorderProjectsAction,
    saveProjectAction,
    toggleProjectFlagAction,
} from "@/lib/actions/admin";
import {cn} from "@/lib/cn";
import {usePendingUploads} from "@/lib/media/use-pending-uploads";
import type {Project} from "@/types/portfolio";

interface ProjectFormState {
    name: string;
    slug: string;
    shortDescription: string;
    coverImageUrl: string | null;
    coverImageAlt: string;
    technologies: string[];
    githubUrl: string;
    liveUrl: string;
    isVisible: boolean;
    isFeatured: boolean;
}

interface ProjectFormErrors {
    name?: string;
    slug?: string;
    shortDescription?: string;
    githubUrl?: string;
    liveUrl?: string;
}

const EMPTY_FORM: ProjectFormState = {
    name: "",
    slug: "",
    shortDescription: "",
    coverImageUrl: null,
    coverImageAlt: "",
    technologies: [],
    githubUrl: "",
    liveUrl: "",
    isVisible: true,
    isFeatured: false,
};

function slugify(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function isValidOptionalUrl(url: string): boolean {
    const trimmed = url.trim();
    return !trimmed || /^https?:\/\/.+/i.test(trimmed);
}

export function ProjectsManager({
                                    initialProjects,
                                }: {
    initialProjects: Project[];
}) {
    const [projects, setProjects] = useState<Project[]>(initialProjects);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [slugTouched, setSlugTouched] = useState(false);
    const [techDraft, setTechDraft] = useState("");
    const [form, setForm] = useState<ProjectFormState>(EMPTY_FORM);
    const [errors, setErrors] = useState<ProjectFormErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingProject, setDeletingProject] = useState<Project | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [reorderError, setReorderError] = useState<string | null>(null);
    const pendingCover = usePendingUploads();

    const sortedProjects = useMemo(
        () => [...projects].sort((a, b) => a.sortOrder - b.sortOrder),
        [projects],
    );

    const handleReorderProjects = useCallback(
        (reordered: Project[]) => {
            const previous = projects;
            const nextProjects = reordered.map((item, idx) => ({
                ...item,
                sortOrder: idx + 1,
            }));
            setProjects(nextProjects);
            setReorderError(null);

            void reorderProjectsAction(nextProjects.map((item) => item.id)).then(
                (result) => {
                    if (!result.ok) {
                        setProjects(previous);
                        setReorderError(result.error);
                    }
                },
            );
        },
        [projects],
    );

    const getProjectId = useCallback((project: Project) => project.id, []);

    const projectDrag = useDragReorder({
        items: sortedProjects,
        getId: getProjectId,
        onReorder: handleReorderProjects,
        dragWholeRow: true,
        orientation: "grid",
    });

    function closeDialog() {
        pendingCover.discardAll();
        setDialogOpen(false);
    }

    function openCreateDialog() {
        pendingCover.discardAll();
        setEditingId(null);
        setSlugTouched(false);
        setTechDraft("");
        setForm(EMPTY_FORM);
        setErrors({});
        setSubmitError(null);
        setDialogOpen(true);
    }

    function openEditDialog(project: Project) {
        pendingCover.discardAll();
        setEditingId(project.id);
        setSlugTouched(true);
        setTechDraft("");
        setForm({
            name: project.name,
            slug: project.slug,
            shortDescription: project.shortDescription,
            coverImageUrl: project.coverImageUrl,
            coverImageAlt: project.coverImageAlt ?? "",
            technologies: [...project.technologies],
            githubUrl: project.githubUrl ?? "",
            liveUrl: project.liveUrl ?? "",
            isVisible: project.isVisible,
            isFeatured: project.isFeatured,
        });
        setErrors({});
        setSubmitError(null);
        setDialogOpen(true);
    }

    function addTechnology(rawValue: string) {
        const cleaned = rawValue.trim().replace(/,+$/, "").trim();
        if (!cleaned) return;
        if (
            form.technologies.some(
                (tech) => tech.toLowerCase() === cleaned.toLowerCase(),
            )
        ) {
            setTechDraft("");
            return;
        }
        setForm((prev) => ({
            ...prev,
            technologies: [...prev.technologies, cleaned],
        }));
        setTechDraft("");
    }

    function handleTechKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            addTechnology(techDraft);
        }
    }

    function removeTechnology(techToRemove: string) {
        setForm((prev) => ({
            ...prev,
            technologies: prev.technologies.filter((tech) => tech !== techToRemove),
        }));
    }

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const nextErrors: ProjectFormErrors = {};
        const normalizedSlug = slugify(form.slug || form.name);

        if (!form.name.trim()) nextErrors.name = "Project name is required.";
        if (!normalizedSlug) {
            nextErrors.slug = "A valid URL slug is required.";
        } else if (
            projects.some(
                (project) =>
                    project.slug === normalizedSlug && project.id !== editingId,
            )
        ) {
            nextErrors.slug = "Another project already uses this slug.";
        }
        if (!form.shortDescription.trim()) {
            nextErrors.shortDescription = "Short description is required.";
        }
        if (!isValidOptionalUrl(form.githubUrl)) {
            nextErrors.githubUrl = "Enter a valid URL starting with https://";
        }
        if (!isValidOptionalUrl(form.liveUrl)) {
            nextErrors.liveUrl = "Enter a valid URL starting with https://";
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        setIsSaving(true);
        setSubmitError(null);

        try {
            const result = await saveProjectAction({
                id: editingId,
                name: form.name.trim(),
                slug: normalizedSlug,
                shortDescription: form.shortDescription.trim(),
                coverImageUrl: form.coverImageUrl,
                coverImageAlt: form.coverImageAlt.trim() || null,
                technologies: form.technologies,
                githubUrl: form.githubUrl.trim() || null,
                liveUrl: form.liveUrl.trim() || null,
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
                setProjects((prev) =>
                    prev.map((item) => (item.id === editingId ? savedRecord : item)),
                );
            } else {
                setProjects((prev) => [...prev, savedRecord]);
            }

            pendingCover.commitSaved(savedRecord.coverImageUrl);
            setDialogOpen(false);
        } finally {
            setIsSaving(false);
        }
    }

    async function toggleProjectFlag(
        project: Project,
        field: "isVisible" | "isFeatured",
        value: boolean,
    ) {
        const previous = projects;
        setProjects((prev) =>
            prev.map((item) =>
                item.id === project.id ? {...item, [field]: value} : item,
            ),
        );

        const result = await toggleProjectFlagAction(project.id, field, value);
        if (!result.ok) {
            setProjects(previous);
        }
    }

    async function confirmDelete() {
        if (!deletingProject || isDeleting) return;
        setIsDeleting(true);
        try {
            const targetId = deletingProject.id;
            const result = await deleteProjectAction(targetId);
            if (result.ok) {
                setProjects((prev) =>
                    prev
                        .filter((item) => item.id !== targetId)
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((item, idx) => ({...item, sortOrder: idx + 1})),
                );
                setDeletingProject(null);
            }
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div>
            <AdminPageHeader
                title="Projects"
                actions={
                    <Button variant="primary" size="sm" onClick={openCreateDialog}>
                        <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                        <span>Add project</span>
                    </Button>
                }
            />

            {reorderError && (
                <Alert variant="error" className="mb-4">
                    {reorderError}
                </Alert>
            )}

            {sortedProjects.length === 0 ? (
                <EmptyState
                    icon={<FolderSimpleIcon size={20}/>}
                    title="No projects yet"
                    description="Create your first project to publish on the portfolio."
                    action={
                        <Button variant="primary" size="sm" onClick={openCreateDialog}>
                            <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                            <span>Add project</span>
                        </Button>
                    }
                />
            ) : (
                <div
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
                    {...projectDrag.containerProps}
                >
                    {sortedProjects.map((project, index) => {
                        const {
                            isDragging,
                            indicatorPosition,
                            ...itemProps
                        } = projectDrag.getItemProps(project.id);

                        return (
                            <div key={project.id} {...itemProps} className="relative flex">
                                {indicatorPosition === "before" && (
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -top-2 right-2 left-2 z-10 h-0.5 rounded-full bg-ink-primary sm:top-2 sm:right-auto sm:bottom-2 sm:-left-2 sm:h-auto sm:w-0.5"
                                    />
                                )}
                                {indicatorPosition === "after" && (
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute right-2 -bottom-2 left-2 z-10 h-0.5 rounded-full bg-ink-primary sm:top-2 sm:-right-2 sm:bottom-2 sm:left-auto sm:h-auto sm:w-0.5"
                                    />
                                )}

                                <Card
                                    className={cn(
                                        "flex w-full flex-col overflow-hidden transition-all",
                                        isDragging && "border-border-strong opacity-50",
                                        !project.isVisible &&
                                        "border-dashed opacity-75 transition-opacity hover:opacity-100",
                                    )}
                                >
                                    <div
                                        className="relative aspect-[2/1] w-full overflow-hidden border-b border-border-subtle bg-surface-elevated">
                                        {project.coverImageUrl ? (
                                            <ShimmerNativeImage
                                                src={project.coverImageUrl}
                                                alt={project.coverImageAlt || `${project.name} cover`}
                                                draggable={false}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div
                                                aria-hidden="true"
                                                className="h-full w-full bg-dot-grid bg-surface-elevated"
                                            />
                                        )}

                                        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                                            {!project.isVisible ? (
                                                <Badge>Hidden</Badge>
                                            ) : project.isFeatured ? (
                                                <Badge variant="success">
                                                    <HeartIcon size={11} weight="fill" aria-hidden="true"/>
                                                    <span>Featured</span>
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="bg-surface-page/90">
                                                    Visible only
                                                </Badge>
                                            )}
                                        </div>
                                    </div>

                                    <CardContent className="flex flex-1 flex-col gap-2.5 p-4">
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <h2 className="truncate text-sm font-bold text-ink-primary">
                                                    {project.name}
                                                </h2>
                                                <DragHandle
                                                    {...projectDrag.getHandleProps(
                                                        project.id,
                                                        index,
                                                        project.name,
                                                    )}
                                                    className="-mr-1 h-7 w-6"
                                                />
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                                                {project.shortDescription}
                                            </p>
                                        </div>

                                        {project.technologies.length > 0 && (
                                            <p className="truncate text-[11px] text-ink-muted">
                                                {project.technologies.join(" · ")}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap gap-3 text-[11px] text-ink-secondary">
                                            {project.githubUrl && (
                                                <a
                                                    href={project.githubUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    draggable={false}
                                                    className="inline-flex items-center gap-1 hover:text-ink-primary"
                                                >
                                                    <span>GitHub</span>
                                                    <ArrowUpRightIcon size={11} aria-hidden="true"/>
                                                </a>
                                            )}
                                            {project.liveUrl && (
                                                <a
                                                    href={project.liveUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    draggable={false}
                                                    className="inline-flex items-center gap-1 hover:text-ink-primary"
                                                >
                                                    <span>Live demo</span>
                                                    <ArrowUpRightIcon size={11} aria-hidden="true"/>
                                                </a>
                                            )}
                                        </div>

                                        <div
                                            className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-3">
                                            <div className="flex items-center gap-1">
                                                <VisibilityToggle
                                                    visible={project.isVisible}
                                                    onChange={(visible) =>
                                                        toggleProjectFlag(project, "isVisible", visible)
                                                    }
                                                    itemName={project.name}
                                                />

                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={
                                                        project.isFeatured
                                                            ? `Remove ${project.name} from featured`
                                                            : `Feature ${project.name} on homepage`
                                                    }
                                                    aria-pressed={project.isFeatured}
                                                    title={project.isFeatured ? "Featured" : "Not featured"}
                                                    onClick={() =>
                                                        toggleProjectFlag(
                                                            project,
                                                            "isFeatured",
                                                            !project.isFeatured,
                                                        )
                                                    }
                                                    className={
                                                        project.isFeatured
                                                            ? "h-7 w-7 text-status-error-solid hover:bg-status-error-bg hover:text-status-error-solid"
                                                            : "h-7 w-7 text-ink-muted"
                                                    }
                                                >
                                                    <HeartIcon
                                                        size={15}
                                                        weight={project.isFeatured ? "fill" : "regular"}
                                                        aria-hidden="true"
                                                    />
                                                </Button>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <Button
                                                    variant="outline"
                                                    size="xs"
                                                    onClick={() => openEditDialog(project)}
                                                >
                                                    <PencilSimpleIcon size={13} aria-hidden="true"/>
                                                    <span>Edit</span>
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Delete ${project.name}`}
                                                    onClick={() => setDeletingProject(project)}
                                                    className="h-7 w-7 text-status-error-ink hover:bg-status-error-bg hover:text-status-error-ink"
                                                >
                                                    <TrashIcon size={14} aria-hidden="true"/>
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        );
                    })}
                </div>
            )}

            <Dialog
                open={dialogOpen}
                onClose={closeDialog}
                title={editingId ? "Edit project" : "Create project"}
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
                            form="project-editor-form"
                            variant="primary"
                            size="sm"
                            isLoading={isSaving}
                        >
                            {isSaving
                                ? "Saving..."
                                : editingId
                                    ? "Save changes"
                                    : "Create project"}
                        </Button>
                    </>
                }
            >
                <form
                    id="project-editor-form"
                    onSubmit={handleSave}
                    noValidate
                    className="space-y-4"
                >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="Project name"
                            required
                            placeholder="Quest"
                            value={form.name}
                            onChange={(event) => {
                                const value = event.target.value;
                                setForm((prev) => ({
                                    ...prev,
                                    name: value,
                                    slug: slugTouched ? prev.slug : slugify(value),
                                }));
                                setErrors((prev) => ({...prev, name: undefined}));
                            }}
                            error={errors.name}
                        />
                        <Input
                            label="Slug"
                            required
                            placeholder="quest"
                            value={form.slug}
                            onChange={(event) => {
                                setSlugTouched(true);
                                setForm((prev) => ({...prev, slug: event.target.value}));
                                setErrors((prev) => ({...prev, slug: undefined}));
                            }}
                            error={errors.slug}
                        />
                    </div>

                    <Textarea
                        label="Short description"
                        required
                        rows={3}
                        placeholder="Concise summary shown on project cards..."
                        value={form.shortDescription}
                        onChange={(event) => {
                            setForm((prev) => ({
                                ...prev,
                                shortDescription: event.target.value,
                            }));
                            setErrors((prev) => ({...prev, shortDescription: undefined}));
                        }}
                        error={errors.shortDescription}
                    />

                    {/* Technologies tag editor */}
                    <div className="space-y-2">
                        <div className="flex items-end gap-2">
                            <Input
                                label="Technologies"
                                placeholder="Type a technology and press Enter (e.g. Kotlin)"
                                value={techDraft}
                                onChange={(event) => setTechDraft(event.target.value)}
                                onKeyDown={handleTechKeyDown}
                                containerClassName="flex-1"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="md"
                                onClick={() => addTechnology(techDraft)}
                            >
                                Add
                            </Button>
                        </div>

                        {form.technologies.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {form.technologies.map((tech) => (
                                    <Badge key={tech} variant="outline" className="pr-1">
                                        <span>{tech}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeTechnology(tech)}
                                            aria-label={`Remove ${tech}`}
                                            className="rounded p-0.5 hover:bg-surface-subtle cursor-pointer"
                                        >
                                            <XIcon size={11} weight="bold" aria-hidden="true"/>
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="GitHub URL"
                            type="url"
                            placeholder="https://github.com/..."
                            value={form.githubUrl}
                            onChange={(event) => {
                                setForm((prev) => ({...prev, githubUrl: event.target.value}));
                                setErrors((prev) => ({...prev, githubUrl: undefined}));
                            }}
                            error={errors.githubUrl}
                        />
                        <Input
                            label="Live / demo URL"
                            type="url"
                            placeholder="https://..."
                            value={form.liveUrl}
                            onChange={(event) => {
                                setForm((prev) => ({...prev, liveUrl: event.target.value}));
                                setErrors((prev) => ({...prev, liveUrl: undefined}));
                            }}
                            error={errors.liveUrl}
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
                            description="Appears on the /projects page."
                        />
                        <Switch
                            checked={form.isFeatured}
                            onCheckedChange={(checked) =>
                                setForm((prev) => ({...prev, isFeatured: checked}))
                            }
                            label="Featured on homepage"
                            description="Displayed in the homepage #projects showcase when visible."
                        />
                    </div>

                    <ImageUploadField
                        label="Cover image"
                        uploadCategory="projects"
                        value={form.coverImageUrl}
                        onChange={(url) =>
                            setForm((prev) => ({...prev, coverImageUrl: url}))
                        }
                        pendingUploads={pendingCover}
                        aspectClassName="h-20 w-40"
                        helperText="Leave empty to use the subtle dot-grid placeholder. Converted to WebP before upload."
                    />

                    {form.coverImageUrl && (
                        <Input
                            label="Cover image alt text"
                            placeholder="Screenshot of application interface"
                            value={form.coverImageAlt}
                            onChange={(event) =>
                                setForm((prev) => ({
                                    ...prev,
                                    coverImageAlt: event.target.value,
                                }))
                            }
                        />
                    )}
                </form>
            </Dialog>

            <ConfirmDialog
                open={deletingProject !== null}
                onClose={() => setDeletingProject(null)}
                onConfirm={confirmDelete}
                isLoading={isDeleting}
                title="Delete project?"
                description={`Are you sure you want to permanently delete "${deletingProject?.name}"?`}
                confirmLabel="Delete project"
            />
        </div>
    );
}
