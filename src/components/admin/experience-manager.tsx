"use client";

import {useMemo, useState, type FormEvent} from "react";
import {
    ArrowRightIcon,
    BriefcaseIcon,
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
    Switch,
    Textarea,
    VisibilityToggle,
} from "@/components/ui";
import {
    deleteExperienceAction,
    saveExperienceAction,
    toggleExperienceVisibilityAction,
} from "@/lib/actions/admin";
import {cn} from "@/lib/cn";
import {formatMonthYear} from "@/lib/formatters";
import {usePendingUploads} from "@/lib/media/use-pending-uploads";
import type {ExperienceEntry} from "@/types/portfolio";

interface ExperienceFormState {
    companyName: string;
    companyLogoUrl: string | null;
    role: string;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
    description: string;
    isVisible: boolean;
}

interface ExperienceFormErrors {
    companyName?: string;
    role?: string;
    startDate?: string;
    endDate?: string;
}

const EMPTY_FORM: ExperienceFormState = {
    companyName: "",
    companyLogoUrl: null,
    role: "",
    startDate: "",
    endDate: "",
    isCurrent: false,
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

export function ExperienceManager({
                                      initialExperiences,
                                  }: {
    initialExperiences: ExperienceEntry[];
}) {
    const [entries, setEntries] = useState<ExperienceEntry[]>(initialExperiences);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<ExperienceFormState>(EMPTY_FORM);
    const [errors, setErrors] = useState<ExperienceFormErrors>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingEntry, setDeletingEntry] = useState<ExperienceEntry | null>(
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

    function openEditDialog(entry: ExperienceEntry) {
        pendingLogo.discardAll();
        setEditingId(entry.id);
        setForm({
            companyName: entry.companyName,
            companyLogoUrl: entry.companyLogoUrl,
            role: entry.role,
            startDate: toMonthInput(entry.startDate),
            endDate: entry.isCurrent ? "" : toMonthInput(entry.endDate),
            isCurrent: entry.isCurrent,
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

        const nextErrors: ExperienceFormErrors = {};
        if (!form.companyName.trim()) {
            nextErrors.companyName = "Company name is required.";
        }
        if (!form.role.trim()) {
            nextErrors.role = "Role / designation is required.";
        }
        if (!form.startDate) {
            nextErrors.startDate = "Start date is required.";
        }
        if (!form.isCurrent && !form.endDate) {
            nextErrors.endDate = "End date is required unless currently working here.";
        } else if (
            !form.isCurrent &&
            form.startDate &&
            form.endDate &&
            form.endDate < form.startDate
        ) {
            nextErrors.endDate = "End date cannot be earlier than start date.";
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }

        setIsSaving(true);
        setSubmitError(null);

        try {
            const result = await saveExperienceAction({
                id: editingId,
                companyName: form.companyName.trim(),
                companyLogoUrl: form.companyLogoUrl,
                role: form.role.trim(),
                startDate: toIsoDate(form.startDate),
                endDate: form.isCurrent ? null : toIsoDate(form.endDate),
                isCurrent: form.isCurrent,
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

            pendingLogo.commitSaved(savedRecord.companyLogoUrl);
            setDialogOpen(false);
        } finally {
            setIsSaving(false);
        }
    }

    async function handleToggleVisibility(entry: ExperienceEntry, nextVisible: boolean) {
        const previous = entries;
        setEntries((prev) =>
            prev.map((item) =>
                item.id === entry.id ? {...item, isVisible: nextVisible} : item,
            ),
        );

        const result = await toggleExperienceVisibilityAction(entry.id, nextVisible);
        if (!result.ok) {
            setEntries(previous);
        }
    }

    async function confirmDelete() {
        if (!deletingEntry || isDeleting) return;
        setIsDeleting(true);
        try {
            const targetId = deletingEntry.id;
            const result = await deleteExperienceAction(targetId);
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
                title="Experience"
                actions={
                    <Button variant="primary" size="sm" onClick={openCreateDialog}>
                        <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                        <span>Add experience</span>
                    </Button>
                }
            />

            {sortedEntries.length === 0 ? (
                <EmptyState
                    icon={<BriefcaseIcon size={20}/>}
                    title="No experience entries yet"
                    description="Add your first role to display on the public timeline."
                    action={
                        <Button variant="primary" size="sm" onClick={openCreateDialog}>
                            <PlusIcon size={14} weight="bold" aria-hidden="true"/>
                            <span>Add experience</span>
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
                                        src={entry.companyLogoUrl}
                                        alt={`${entry.companyName} logo`}
                                        fallbackLabel={entry.companyName}
                                        size="md"
                                        shape="rounded"
                                        variant="flush"
                                    />

                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-sm font-bold text-ink-primary">
                                                {entry.role}
                                            </h2>
                                            {entry.isCurrent && (
                                                <Badge variant="success">Current</Badge>
                                            )}
                                            {!entry.isVisible && <Badge>Hidden</Badge>}
                                        </div>

                                        <p className="text-xs font-medium text-ink-secondary">
                                            {entry.companyName}
                                        </p>

                                        <p className="inline-flex items-center gap-1.5 text-xs tabular-nums text-ink-muted">
                                            <span>{formatMonthYear(entry.startDate)}</span>
                                            <ArrowRightIcon size={11} weight="bold" aria-hidden="true"/>
                                            <span>
                        {entry.isCurrent || !entry.endDate
                            ? "Present"
                            : formatMonthYear(entry.endDate)}
                      </span>
                                        </p>

                                        {entry.description && (
                                            <p className="max-w-xl pt-1 text-xs text-ink-muted">
                                                {entry.description}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                                    <VisibilityToggle
                                        visible={entry.isVisible}
                                        onChange={(visible) =>
                                            handleToggleVisibility(entry, visible)
                                        }
                                        itemName={entry.role}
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
                                        aria-label={`Delete ${entry.role}`}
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

            {/* Create / Edit Dialog */}
            <Dialog
                open={dialogOpen}
                onClose={closeDialog}
                title={editingId ? "Edit experience" : "Add experience"}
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
                            form="experience-editor-form"
                            variant="primary"
                            size="sm"
                            isLoading={isSaving}
                        >
                            {isSaving
                                ? "Saving..."
                                : editingId
                                    ? "Save changes"
                                    : "Create experience"}
                        </Button>
                    </>
                }
            >
                <form
                    id="experience-editor-form"
                    onSubmit={handleSave}
                    noValidate
                    className="space-y-4"
                >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Input
                            label="Company name"
                            required
                            placeholder="Mygate"
                            value={form.companyName}
                            onChange={(event) => {
                                setForm((prev) => ({...prev, companyName: event.target.value}));
                                setErrors((prev) => ({...prev, companyName: undefined}));
                            }}
                            error={errors.companyName}
                        />
                        <Input
                            label="Role / designation"
                            required
                            placeholder="Software Engineer I"
                            value={form.role}
                            onChange={(event) => {
                                setForm((prev) => ({...prev, role: event.target.value}));
                                setErrors((prev) => ({...prev, role: undefined}));
                            }}
                            error={errors.role}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                            disabled={form.isCurrent}
                            required={!form.isCurrent}
                            value={form.isCurrent ? "" : form.endDate}
                            onChange={(value) => {
                                setForm((prev) => ({...prev, endDate: value}));
                                setErrors((prev) => ({...prev, endDate: undefined}));
                            }}
                            error={errors.endDate}
                            helperText={
                                form.isCurrent
                                    ? "Public website displays Present for ongoing roles."
                                    : undefined
                            }
                        />
                    </div>

                    <div
                        className="space-y-3 rounded-[var(--radius-lg)] border border-border-subtle bg-surface-elevated p-3.5">
                        <Switch
                            checked={form.isCurrent}
                            onCheckedChange={(checked) => {
                                setForm((prev) => ({
                                    ...prev,
                                    isCurrent: checked,
                                    endDate: checked ? "" : prev.endDate,
                                }));
                                setErrors((prev) => ({...prev, endDate: undefined}));
                            }}
                            label="Currently working in this role"
                            description="Clears end date and displays Present publicly."
                        />
                        <VisibilityToggle
                            visible={form.isVisible}
                            onChange={(visible) =>
                                setForm((prev) => ({...prev, isVisible: visible}))
                            }
                            label="Visible on public portfolio"
                        />
                    </div>

                    <Textarea
                        label="Description"
                        rows={3}
                        placeholder="Brief highlights or responsibilities..."
                        value={form.description}
                        onChange={(event) =>
                            setForm((prev) => ({...prev, description: event.target.value}))
                        }
                    />

                    <ImageUploadField
                        label="Company logo"
                        uploadCategory="company-logos"
                        value={form.companyLogoUrl}
                        onChange={(url) =>
                            setForm((prev) => ({...prev, companyLogoUrl: url}))
                        }
                        pendingUploads={pendingLogo}
                        aspectClassName="h-20 w-20"
                        previewObjectFit="contain"
                    />
                </form>
            </Dialog>

            <ConfirmDialog
                open={deletingEntry !== null}
                onClose={() => setDeletingEntry(null)}
                onConfirm={confirmDelete}
                isLoading={isDeleting}
                title="Delete experience entry?"
                description={`Are you sure you want to delete "${deletingEntry?.role}" at ${deletingEntry?.companyName}? This action cannot be undone.`}
                confirmLabel="Delete experience"
            />
        </div>
    );
}
