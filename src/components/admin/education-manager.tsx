"use client";

import {useMemo, useState, type FormEvent} from "react";
import {
    ArrowRightIcon,
    GraduationCapIcon,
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
    Dialog,
    EmptyState,
    ImageUploadField,
    Input,
    LogoAvatar,
    MonthPicker,
    Textarea,
    VisibilityToggle,
} from "@/components/ui";
import {
    deleteEducationAction,
    saveEducationAction,
    toggleEducationVisibilityAction,
} from "@/lib/actions/admin";
import {cn} from "@/lib/cn";
import {formatYear} from "@/lib/formatters";
import {usePendingUploads} from "@/lib/media/use-pending-uploads";
import type {EducationEntry} from "@/types/portfolio";

interface EducationFormState {
    institutionName: string;
    institutionLogoUrl: string | null;
    degree: string;
    field: string;
    startDate: string;
    endDate: string;
    cgpa: string;
    description: string;
    isVisible: boolean;
}

interface EducationFormErrors {
    institutionName?: string;
    degree?: string;
    startDate?: string;
    endDate?: string;
}

const EMPTY_FORM: EducationFormState = {
    institutionName: "",
    institutionLogoUrl: null,
    degree: "",
    field: "",
    startDate: "",
    endDate: "",
    cgpa: "",
    description: "",
    isVisible: true,
};

function toMonthInput(isoDate: string | null): string {
    if (!isoDate) return "";
    return isoDate.slice(0, 7);
}

function toIsoDate(monthValue: string): string {
    return monthValue.length === 7 ? `${monthValue}-01` : monthValue;
}

export function EducationManager({
                                     initialEducation,
                                 }: {
    initialEducation: EducationEntry[];
}) {
    const [entries, setEntries] = useState<EducationEntry[]>(initialEducation);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<EducationFormState>(EMPTY_FORM);
    const [errors, setErrors] = useState<EducationFormErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingEntry, setDeletingEntry] = useState<EducationEntry | null>(
        null,
    );
    const [isDeleting, setIsDeleting] = useState(false);
    const pendingLogo = usePendingUploads();

    // Strictly enforce start_date DESC chronological ordering (no manual sort_order).
    const sortedEntries = useMemo(
        () =>
            [...entries].sort((a, b) => b.startDate.localeCompare(a.startDate)),
        [entries],
    );

    function closeDialog() {
        pendingLogo.discardAll();
        setDialogOpen(false);
    }

    function openCreateDialog() {
        pendingLogo.discardAll();
        setEditingId(null);
        setForm(EMPTY_FORM);
        setErrors({});
        setSubmitError(null);
        setDialogOpen(true);
    }

    function openEditDialog(entry: EducationEntry) {
        pendingLogo.discardAll();
        setEditingId(entry.id);
        setForm({
            institutionName: entry.institutionName,
            institutionLogoUrl: entry.institutionLogoUrl,
            degree: entry.degree,
            field: entry.field ?? "",
            startDate: toMonthInput(entry.startDate),
            endDate: toMonthInput(entry.endDate),
            cgpa: entry.cgpa ?? "",
            description: entry.description ?? "",
            isVisible: entry.isVisible,
        });
        setErrors({});
        setSubmitError(null);
        setDialogOpen(true);
    }

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;

        const nextErrors: EducationFormErrors = {};
        if (!form.institutionName.trim()) {
            nextErrors.institutionName = "Institution name is required.";
        }
        if (!form.degree.trim()) {
            nextErrors.degree = "Degree is required.";
        }
        if (!form.startDate) {
            nextErrors.startDate = "Start date is required.";
        }
        if (form.startDate && form.endDate && form.endDate < form.startDate) {
            nextErrors.endDate = "End date cannot be earlier than start date.";
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        setIsSaving(true);
        setSubmitError(null);

        try {
            const result = await saveEducationAction({
                id: editingId,
                institutionName: form.institutionName.trim(),
                institutionLogoUrl: form.institutionLogoUrl,
                degree: form.degree.trim(),
                field: form.field.trim() || null,
                startDate: toIsoDate(form.startDate),
                endDate: form.endDate ? toIsoDate(form.endDate) : null,
                cgpa: form.cgpa.trim() || null,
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
                setEntries((prev) =>
                    prev.map((item) => (item.id === editingId ? savedRecord : item)),
                );
            } else {
                setEntries((prev) => [savedRecord, ...prev]);
            }

            pendingLogo.commitSaved(savedRecord.institutionLogoUrl);
            setDialogOpen(false);
        } finally {
            setIsSaving(false);
        }
    }

    async function handleToggleVisibility(entry: EducationEntry, nextVisible: boolean) {
        const previous = entries;
        setEntries((prev) =>
            prev.map((item) =>
                item.id === entry.id ? {...item, isVisible: nextVisible} : item,
            ),
        );

        const result = await toggleEducationVisibilityAction(entry.id, nextVisible);
        if (!result.ok) {
            setEntries(previous);
        }
    }

    async function confirmDelete() {
        if (!deletingEntry || isDeleting) return;
        setIsDeleting(true);
        try {
            const targetId = deletingEntry.id;
            const result = await deleteEducationAction(targetId);
            if (result.ok) {
                setEntries((prev) => prev.filter((item) => item.id !== targetId));
                setDeletingEntry(null);
            }
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div>
            <AdminPageHeader
                title="Education"
                actions={
                    <Button variant="primary" size="sm" onClick={openCreateDialog}>
                        <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                        <span>Add education</span>
                    </Button>
                }
            />

            {sortedEntries.length === 0 ? (
                <EmptyState
                    icon={<GraduationCapIcon size={20}/>}
                    title="No education entries yet"
                    description="Add your degrees and academic credentials."
                    action={
                        <Button variant="primary" size="sm" onClick={openCreateDialog}>
                            <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                            <span>Add education</span>
                        </Button>
                    }
                />
            ) : (
                <div className="space-y-3">
                    {sortedEntries.map((entry) => (
                        <Card
                            key={entry.id}
                            className={cn(
                                !entry.isVisible &&
                                "border-dashed opacity-75 transition-opacity hover:opacity-100",
                            )}
                        >
                            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex min-w-0 items-start gap-3.5">
                                    <LogoAvatar
                                        src={entry.institutionLogoUrl}
                                        alt={`${entry.institutionName} logo`}
                                        fallbackLabel={entry.institutionName}
                                        size="md"
                                        shape="circle"
                                    />

                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-sm font-bold text-ink-primary">
                                                {entry.degree}
                                                {entry.field ? ` · ${entry.field}` : ""}
                                            </h2>
                                            {!entry.isVisible && <Badge>Hidden</Badge>}
                                        </div>

                                        <p className="text-xs text-ink-secondary">
                                            {entry.institutionName}
                                        </p>

                                        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <span>{formatYear(entry.startDate)}</span>
                        <ArrowRightIcon size={11} weight="bold" aria-hidden="true"/>
                        <span>
                          {entry.endDate ? formatYear(entry.endDate) : "Present"}
                        </span>
                      </span>
                                            {entry.cgpa && <span>CGPA: {entry.cgpa}</span>}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                                    <VisibilityToggle
                                        visible={entry.isVisible}
                                        onChange={(visible) =>
                                            handleToggleVisibility(entry, visible)
                                        }
                                        itemName={entry.degree}
                                    />

                                    <Button
                                        variant="outline"
                                        size="xs"
                                        onClick={() => openEditDialog(entry)}
                                    >
                                        <PencilSimpleIcon size={13} aria-hidden="true"/>
                                        <span>Edit</span>
                                    </Button>

                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Delete ${entry.degree}`}
                                        onClick={() => setDeletingEntry(entry)}
                                        className="h-7 w-7 text-status-error-ink hover:bg-status-error-bg hover:text-status-error-ink"
                                    >
                                        <TrashIcon size={14} aria-hidden="true"/>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            <Dialog
                open={dialogOpen}
                onClose={closeDialog}
                title={editingId ? "Edit education entry" : "Add education entry"}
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
                            form="education-editor-form"
                            variant="primary"
                            size="sm"
                            isLoading={isSaving}
                        >
                            {isSaving
                                ? "Saving..."
                                : editingId
                                    ? "Save changes"
                                    : "Create education"}
                        </Button>
                    </>
                }
            >
                <form
                    id="education-editor-form"
                    onSubmit={handleSave}
                    noValidate
                    className="space-y-4"
                >
                    <Input
                        label="Institution name"
                        required
                        placeholder="Vellore Institute of Technology (VIT), Vellore"
                        value={form.institutionName}
                        onChange={(event) => {
                            setForm((prev) => ({
                                ...prev,
                                institutionName: event.target.value,
                            }));
                            setErrors((prev) => ({...prev, institutionName: undefined}));
                        }}
                        error={errors.institutionName}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="Degree"
                            required
                            placeholder="Master of Computer Applications (MCA)"
                            value={form.degree}
                            onChange={(event) => {
                                setForm((prev) => ({...prev, degree: event.target.value}));
                                setErrors((prev) => ({...prev, degree: undefined}));
                            }}
                            error={errors.degree}
                        />
                        <Input
                            label="Field / program"
                            placeholder="Computer Science"
                            value={form.field}
                            onChange={(event) =>
                                setForm((prev) => ({...prev, field: event.target.value}))
                            }
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <MonthPicker
                            label="Start date"
                            required
                            value={form.startDate}
                            onChange={(value) => {
                                setForm((prev) => ({...prev, startDate: value}));
                                setErrors((prev) => ({...prev, startDate: undefined}));
                            }}
                            error={errors.startDate}
                        />
                        <MonthPicker
                            label="End date"
                            value={form.endDate}
                            onChange={(value) => {
                                setForm((prev) => ({...prev, endDate: value}));
                                setErrors((prev) => ({...prev, endDate: undefined}));
                            }}
                            error={errors.endDate}
                        />
                        <Input
                            label="CGPA"
                            placeholder="9.45"
                            value={form.cgpa}
                            onChange={(event) =>
                                setForm((prev) => ({...prev, cgpa: event.target.value}))
                            }
                        />
                    </div>

                    <Textarea
                        label="Description"
                        rows={3}
                        placeholder="Relevant coursework, honors, or thesis..."
                        value={form.description}
                        onChange={(event) =>
                            setForm((prev) => ({...prev, description: event.target.value}))
                        }
                    />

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
                        label="Institution logo"
                        uploadCategory="education-logos"
                        value={form.institutionLogoUrl}
                        onChange={(url) =>
                            setForm((prev) => ({...prev, institutionLogoUrl: url}))
                        }
                        pendingUploads={pendingLogo}
                        aspectClassName="h-20 w-20 rounded-full"
                        previewObjectFit="contain"
                    />
                </form>
            </Dialog>

            <ConfirmDialog
                open={deletingEntry !== null}
                onClose={() => setDeletingEntry(null)}
                onConfirm={confirmDelete}
                isLoading={isDeleting}
                title="Delete education entry?"
                description={`Are you sure you want to delete "${deletingEntry?.degree}"? This action cannot be undone.`}
                confirmLabel="Delete education"
            />
        </div>
    );
}
