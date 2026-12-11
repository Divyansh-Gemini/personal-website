"use client";

import {
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type ReactNode,
} from "react";
import {createPortal} from "react-dom";
import {
    CalendarBlankIcon,
    CaretDownIcon,
    CaretLeftIcon,
    CaretRightIcon,
    XIcon,
} from "@phosphor-icons/react";
import {cn} from "@/lib/cn";

const MONTHS_SHORT = [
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

const MONTHS_LONG = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
] as const;

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

const POPOVER_WIDTH = 288;
const POPOVER_ESTIMATED_HEIGHT = 336;
const VIEWPORT_MARGIN = 12;

function pad2(num: number): string {
    return String(num).padStart(2, "0");
}

function parseMonthValue(value: string): { year: number; month: number } | null {
    const match = /^(\d{4})-(\d{2})$/.exec(value.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    if (month < 0 || month > 11) return null;
    return {year, month};
}

function parseDateValue(
    value: string,
): { year: number; month: number; day: number } | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    if (month < 0 || month > 11 || day < 1 || day > 31) return null;
    const date = new Date(year, month, day);
    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month ||
        date.getDate() !== day
    ) {
        return null;
    }
    return {year, month, day};
}

function formatMonthDisplay(value: string): string {
    const parsed = parseMonthValue(value);
    if (!parsed) return "";
    return `${MONTHS_SHORT[parsed.month]} ${parsed.year}`;
}

function formatDateDisplay(value: string): string {
    const parsed = parseDateValue(value);
    if (!parsed) return "";
    return `${parsed.day} ${MONTHS_SHORT[parsed.month]} ${parsed.year}`;
}

type ParsedPartialDate =
    | { precision: "year"; year: number }
    | { precision: "month"; year: number; month: number }
    | { precision: "day"; year: number; month: number; day: number };

function parsePartialDateValue(value: string): ParsedPartialDate | null {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const full = parseDateValue(trimmed);
    if (full) {
        return {precision: "day", ...full};
    }

    const month = parseMonthValue(trimmed);
    if (month) {
        return {precision: "month", ...month};
    }

    const yearMatch = /^(\d{4})$/.exec(trimmed);
    if (yearMatch) {
        const year = Number(yearMatch[1]);
        if (year >= 1000 && year <= 9999) {
            return {precision: "year", year};
        }
    }

    return null;
}

function formatPartialDateDisplay(value: string): string {
    const parsed = parsePartialDateValue(value);
    if (!parsed) return "";
    if (parsed.precision === "year") return String(parsed.year);
    if (parsed.precision === "month") {
        return `${MONTHS_SHORT[parsed.month]} ${parsed.year}`;
    }
    return `${parsed.day} ${MONTHS_SHORT[parsed.month]} ${parsed.year}`;
}

function getDecadeStart(year: number): number {
    return Math.floor(year / 12) * 12;
}

interface PickerShellProps {
    id?: string;
    label?: string;
    helperText?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    clearable?: boolean;
    displayValue: string;
    placeholder: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onClear?: () => void;
    containerClassName?: string;
    popoverAriaLabel: string;
    popoverContent: ReactNode;
}

function PickerShell({
                         id,
                         label,
                         helperText,
                         error,
                         required,
                         disabled,
                         clearable = false,
                         displayValue,
                         placeholder,
                         open,
                         onOpenChange,
                         onClear,
                         containerClassName,
                         popoverAriaLabel,
                         popoverContent,
                     }: PickerShellProps) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = error ? `${fieldId}-error` : undefined;
    const helperId = helperText && !error ? `${fieldId}-helper` : undefined;
    const describedBy = errorId ?? helperId;

    const triggerRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);
    const [popoverStyle, setPopoverStyle] = useState<CSSProperties | null>(null);

    const updatePosition = useCallback(() => {
        const trigger = triggerRef.current;
        if (!trigger) return;

        const rect = trigger.getBoundingClientRect();
        const actualHeight =
            popoverRef.current?.offsetHeight || POPOVER_ESTIMATED_HEIGHT;
        const width = Math.min(
            Math.max(POPOVER_WIDTH, rect.width),
            window.innerWidth - VIEWPORT_MARGIN * 2,
        );

        const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_MARGIN;
        const spaceAbove = rect.top - VIEWPORT_MARGIN;
        const openAbove = spaceBelow < actualHeight && spaceAbove > spaceBelow;

        const top = openAbove
            ? Math.max(VIEWPORT_MARGIN, rect.top - actualHeight - 6)
            : Math.min(
                window.innerHeight - actualHeight - VIEWPORT_MARGIN,
                rect.bottom + 6,
            );

        const left = Math.min(
            Math.max(VIEWPORT_MARGIN, rect.left),
            window.innerWidth - width - VIEWPORT_MARGIN,
        );

        setPopoverStyle({
            position: "fixed",
            top,
            left,
            width,
        });
    }, []);

    useEffect(() => {
        if (!open) return;

        updatePosition();
        const rafId = window.requestAnimationFrame(updatePosition);

        function handlePointerDown(event: MouseEvent) {
            const target = event.target as Node;
            if (
                triggerRef.current?.contains(target) ||
                popoverRef.current?.contains(target)
            ) {
                return;
            }
            onOpenChange(false);
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopImmediatePropagation();
                onOpenChange(false);
                triggerRef.current?.focus();
            }
        }

        window.addEventListener("mousedown", handlePointerDown);
        window.addEventListener("keydown", handleKeyDown, true);
        window.addEventListener("scroll", updatePosition, true);
        window.addEventListener("resize", updatePosition);

        let resizeObserver: ResizeObserver | null = null;
        if (typeof ResizeObserver !== "undefined" && popoverRef.current) {
            resizeObserver = new ResizeObserver(updatePosition);
            resizeObserver.observe(popoverRef.current);
        }

        return () => {
            window.cancelAnimationFrame(rafId);
            resizeObserver?.disconnect();
            window.removeEventListener("mousedown", handlePointerDown);
            window.removeEventListener("keydown", handleKeyDown, true);
            window.removeEventListener("scroll", updatePosition, true);
            window.removeEventListener("resize", updatePosition);
        };
    }, [open, onOpenChange, updatePosition]);

    const showClear = clearable && Boolean(displayValue) && !disabled && onClear;

    return (
        <div className={cn("flex flex-col gap-1.5", containerClassName)}>
            {label && (
                <label
                    htmlFor={fieldId}
                    className="text-xs font-medium text-ink-primary"
                >
                    {label}
                    {required && (
                        <span aria-hidden="true" className="ml-0.5 text-status-error-solid">
              *
            </span>
                    )}
                </label>
            )}

            <div className="relative">
                <button
                    ref={triggerRef}
                    id={fieldId}
                    type="button"
                    disabled={disabled}
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    aria-describedby={describedBy}
                    onClick={() => onOpenChange(!open)}
                    className={cn(
                        "flex h-10 w-full items-center gap-2.5 rounded-[var(--radius-md)] border bg-surface-page pl-3 text-left text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:ring-offset-1 focus:ring-offset-[var(--focus-ring-offset)] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer",
                        showClear ? "pr-14" : "pr-8",
                        error
                            ? "border-status-error-border focus:border-status-error-ink"
                            : open
                                ? "border-border-strong"
                                : "border-border-default hover:border-border-strong focus:border-border-strong",
                    )}
                >
                    <CalendarBlankIcon
                        size={15}
                        aria-hidden="true"
                        className="shrink-0 text-ink-muted"
                    />
                    <span
                        className={cn(
                            "min-w-0 flex-1 truncate tabular-nums",
                            displayValue ? "text-ink-primary" : "text-ink-placeholder",
                        )}
                    >
            {displayValue || placeholder}
          </span>
                </button>

                {showClear && (
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onClear();
                        }}
                        aria-label={`Clear ${label ?? "date"}`}
                        className="absolute top-1/2 right-7 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                    >
                        <XIcon size={12} weight="bold" aria-hidden="true"/>
                    </button>
                )}

                <CaretDownIcon
                    size={13}
                    weight="bold"
                    aria-hidden="true"
                    className={cn(
                        "pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-muted transition-transform duration-150",
                        open && "rotate-180",
                    )}
                />
            </div>

            {error ? (
                <p id={errorId} role="alert" className="text-xs text-status-error-ink">
                    {error}
                </p>
            ) : helperText ? (
                <p id={helperId} className="text-xs text-ink-muted">
                    {helperText}
                </p>
            ) : null}

            {open &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        ref={popoverRef}
                        role="dialog"
                        aria-label={popoverAriaLabel}
                        style={popoverStyle ?? {position: "fixed", visibility: "hidden"}}
                        className="z-[70] rounded-[var(--radius-xl)] border border-border-default bg-surface-page p-3 shadow-[var(--shadow-modal)]"
                    >
                        {popoverContent}
                    </div>,
                    document.body,
                )}
        </div>
    );
}

/* ============================================================================
   MonthPicker — YYYY-MM selection with instant month & year-range switching
   ============================================================================ */

export interface MonthPickerProps {
    id?: string;
    label?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    helperText?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    containerClassName?: string;
}

export function MonthPicker({
                                id,
                                label,
                                value,
                                onChange,
                                placeholder = "Select month & year",
                                helperText,
                                error,
                                required = false,
                                disabled = false,
                                containerClassName,
                            }: MonthPickerProps) {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const parsed = useMemo(() => parseMonthValue(value), [value]);
    const [open, setOpen] = useState(false);
    const [view, setView] = useState<"months" | "years">("months");
    const [viewYear, setViewYear] = useState<number>(parsed?.year ?? currentYear);
    const [decadeStart, setDecadeStart] = useState<number>(
        getDecadeStart(parsed?.year ?? currentYear),
    );

    function handleOpenChange(nextOpen: boolean) {
        if (nextOpen) {
            const targetYear = parsed?.year ?? currentYear;
            setView("months");
            setViewYear(targetYear);
            setDecadeStart(getDecadeStart(targetYear));
        }
        setOpen(nextOpen);
    }

    function selectMonth(year: number, monthIndex: number) {
        onChange(`${year}-${pad2(monthIndex + 1)}`);
        setOpen(false);
    }

    const years = Array.from({length: 12}, (_, idx) => decadeStart + idx);

    const popoverContent = (
        <div className="space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between gap-1">
                <button
                    type="button"
                    onClick={() => {
                        if (view === "months") {
                            setViewYear((y) => y - 1);
                        } else {
                            setDecadeStart((d) => d - 12);
                        }
                    }}
                    aria-label={view === "months" ? "Previous year" : "Previous years"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    <CaretLeftIcon size={14} weight="bold" aria-hidden="true"/>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        if (view === "months") {
                            setDecadeStart(getDecadeStart(viewYear));
                            setView("years");
                        } else {
                            setView("months");
                        }
                    }}
                    className="inline-flex items-center gap-1 rounded-[var(--radius-md)] px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-primary transition-colors hover:bg-surface-subtle cursor-pointer"
                >
          <span>
            {view === "months"
                ? viewYear
                : `${decadeStart} – ${decadeStart + 11}`}
          </span>
                </button>

                <button
                    type="button"
                    onClick={() => {
                        if (view === "months") {
                            setViewYear((y) => y + 1);
                        } else {
                            setDecadeStart((d) => d + 12);
                        }
                    }}
                    aria-label={view === "months" ? "Next year" : "Next years"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    <CaretRightIcon size={14} weight="bold" aria-hidden="true"/>
                </button>
            </div>

            {/* Grid */}
            {view === "months" ? (
                <div className="grid grid-cols-3 gap-1.5">
                    {MONTHS_SHORT.map((monthLabel, monthIdx) => {
                        const isSelected =
                            parsed?.year === viewYear && parsed?.month === monthIdx;
                        const isCurrent =
                            viewYear === currentYear && monthIdx === currentMonth;

                        return (
                            <button
                                key={monthLabel}
                                type="button"
                                onClick={() => selectMonth(viewYear, monthIdx)}
                                className={cn(
                                    "h-9 rounded-[var(--radius-md)] text-xs font-medium transition-colors cursor-pointer",
                                    isSelected
                                        ? "bg-surface-inverted text-ink-inverted"
                                        : isCurrent
                                            ? "border border-border-strong text-ink-primary hover:bg-surface-subtle"
                                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
                                )}
                            >
                                {monthLabel}
                            </button>
                        );
                    })}
                </div>
            ) : (
                <div className="grid grid-cols-3 gap-1.5">
                    {years.map((year) => {
                        const isSelected = parsed?.year === year;
                        const isCurrent = year === currentYear;

                        return (
                            <button
                                key={year}
                                type="button"
                                onClick={() => {
                                    setViewYear(year);
                                    setView("months");
                                }}
                                className={cn(
                                    "h-9 rounded-[var(--radius-md)] text-xs font-medium tabular-nums transition-colors cursor-pointer",
                                    isSelected
                                        ? "bg-surface-inverted text-ink-inverted"
                                        : isCurrent
                                            ? "border border-border-strong text-ink-primary hover:bg-surface-subtle"
                                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
                                )}
                            >
                                {year}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Footer actions */}
            <div className="flex items-center justify-between border-t border-border-subtle pt-2.5">
                <button
                    type="button"
                    onClick={() => selectMonth(currentYear, currentMonth)}
                    className="rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    This month
                </button>

                {!required && value && (
                    <button
                        type="button"
                        onClick={() => {
                            onChange("");
                            setOpen(false);
                        }}
                        className="rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                    >
                        Clear
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <PickerShell
            id={id}
            label={label}
            helperText={helperText}
            error={error}
            required={required}
            disabled={disabled}
            clearable={!required}
            displayValue={formatMonthDisplay(value)}
            placeholder={placeholder}
            open={open}
            onOpenChange={handleOpenChange}
            onClear={() => onChange("")}
            containerClassName={containerClassName}
            popoverAriaLabel={`Choose ${label ?? "month and year"}`}
            popoverContent={popoverContent}
        />
    );
}

/* ============================================================================
   DatePicker — YYYY-MM-DD calendar with days / months / years navigation
   ============================================================================ */

export interface DatePickerProps {
    id?: string;
    label?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    helperText?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    containerClassName?: string;
}

interface CalendarCell {
    year: number;
    month: number;
    day: number;
    inCurrentMonth: boolean;
}

function buildCalendarGrid(year: number, month: number): CalendarCell[] {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const prevMonthDate = new Date(year, month - 1, 1);
    const nextMonthDate = new Date(year, month + 1, 1);

    const cells: CalendarCell[] = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
        cells.push({
            year: prevMonthDate.getFullYear(),
            month: prevMonthDate.getMonth(),
            day: daysInPrevMonth - i,
            inCurrentMonth: false,
        });
    }

    for (let day = 1; day <= daysInMonth; day++) {
        cells.push({
            year,
            month,
            day,
            inCurrentMonth: true,
        });
    }

    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
        cells.push({
            year: nextMonthDate.getFullYear(),
            month: nextMonthDate.getMonth(),
            day,
            inCurrentMonth: false,
        });
    }

    return cells;
}

export function DatePicker({
                               id,
                               label,
                               value,
                               onChange,
                               placeholder = "Select date",
                               helperText,
                               error,
                               required = false,
                               disabled = false,
                               containerClassName,
                           }: DatePickerProps) {
    const now = new Date();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth();
    const todayDay = now.getDate();

    const parsed = useMemo(() => parseDateValue(value), [value]);
    const [open, setOpen] = useState(false);
    const [view, setView] = useState<"days" | "months" | "years">("days");
    const [viewYear, setViewYear] = useState<number>(parsed?.year ?? todayYear);
    const [viewMonth, setViewMonth] = useState<number>(
        parsed?.month ?? todayMonth,
    );
    const [decadeStart, setDecadeStart] = useState<number>(
        getDecadeStart(parsed?.year ?? todayYear),
    );

    function handleOpenChange(nextOpen: boolean) {
        if (nextOpen) {
            const targetYear = parsed?.year ?? todayYear;
            const targetMonth = parsed?.month ?? todayMonth;
            setView("days");
            setViewYear(targetYear);
            setViewMonth(targetMonth);
            setDecadeStart(getDecadeStart(targetYear));
        }
        setOpen(nextOpen);
    }

    function selectDate(year: number, monthIndex: number, day: number) {
        onChange(`${year}-${pad2(monthIndex + 1)}-${pad2(day)}`);
        setOpen(false);
    }

    function stepBackward() {
        if (view === "days") {
            if (viewMonth === 0) {
                setViewYear((y) => y - 1);
                setViewMonth(11);
            } else {
                setViewMonth((m) => m - 1);
            }
        } else if (view === "months") {
            setViewYear((y) => y - 1);
        } else {
            setDecadeStart((d) => d - 12);
        }
    }

    function stepForward() {
        if (view === "days") {
            if (viewMonth === 11) {
                setViewYear((y) => y + 1);
                setViewMonth(0);
            } else {
                setViewMonth((m) => m + 1);
            }
        } else if (view === "months") {
            setViewYear((y) => y + 1);
        } else {
            setDecadeStart((d) => d + 12);
        }
    }

    const cells = useMemo(
        () => buildCalendarGrid(viewYear, viewMonth),
        [viewYear, viewMonth],
    );
    const years = Array.from({length: 12}, (_, idx) => decadeStart + idx);

    const popoverContent = (
        <div className="space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between gap-1">
                <button
                    type="button"
                    onClick={stepBackward}
                    aria-label="Previous"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    <CaretLeftIcon size={14} weight="bold" aria-hidden="true"/>
                </button>

                <div className="flex items-center gap-1">
                    {view === "days" && (
                        <>
                            <button
                                type="button"
                                onClick={() => setView("months")}
                                className="rounded-[var(--radius-md)] px-2 py-1 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-subtle cursor-pointer"
                            >
                                {MONTHS_LONG[viewMonth]}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setDecadeStart(getDecadeStart(viewYear));
                                    setView("years");
                                }}
                                className="rounded-[var(--radius-md)] px-2 py-1 text-xs font-semibold tabular-nums text-ink-primary transition-colors hover:bg-surface-subtle cursor-pointer"
                            >
                                {viewYear}
                            </button>
                        </>
                    )}

                    {view === "months" && (
                        <button
                            type="button"
                            onClick={() => {
                                setDecadeStart(getDecadeStart(viewYear));
                                setView("years");
                            }}
                            className="rounded-[var(--radius-md)] px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-primary transition-colors hover:bg-surface-subtle cursor-pointer"
                        >
                            {viewYear}
                        </button>
                    )}

                    {view === "years" && (
                        <button
                            type="button"
                            onClick={() => setView("days")}
                            className="rounded-[var(--radius-md)] px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-primary transition-colors hover:bg-surface-subtle cursor-pointer"
                        >
                            {`${decadeStart} – ${decadeStart + 11}`}
                        </button>
                    )}
                </div>

                <button
                    type="button"
                    onClick={stepForward}
                    aria-label="Next"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    <CaretRightIcon size={14} weight="bold" aria-hidden="true"/>
                </button>
            </div>

            {/* Days view */}
            {view === "days" && (
                <div className="space-y-1">
                    <div className="grid grid-cols-7 gap-0.5 text-center">
                        {WEEKDAYS.map((weekday) => (
                            <span
                                key={weekday}
                                className="py-1 text-[10px] font-semibold text-ink-muted"
                            >
                {weekday}
              </span>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-0.5">
                        {cells.map((cell) => {
                            const isSelected =
                                parsed?.year === cell.year &&
                                parsed?.month === cell.month &&
                                parsed?.day === cell.day;
                            const isToday =
                                cell.year === todayYear &&
                                cell.month === todayMonth &&
                                cell.day === todayDay;

                            return (
                                <button
                                    key={`${cell.year}-${cell.month}-${cell.day}`}
                                    type="button"
                                    onClick={() => selectDate(cell.year, cell.month, cell.day)}
                                    className={cn(
                                        "flex h-8 w-full items-center justify-center rounded-[var(--radius-md)] text-xs tabular-nums transition-colors cursor-pointer",
                                        isSelected
                                            ? "bg-surface-inverted font-semibold text-ink-inverted"
                                            : isToday
                                                ? "border border-border-strong font-semibold text-ink-primary hover:bg-surface-subtle"
                                                : cell.inCurrentMonth
                                                    ? "text-ink-primary hover:bg-surface-subtle"
                                                    : "text-ink-placeholder hover:bg-surface-subtle hover:text-ink-secondary",
                                    )}
                                >
                                    {cell.day}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Months view */}
            {view === "months" && (
                <div className="grid grid-cols-3 gap-1.5">
                    {MONTHS_SHORT.map((monthLabel, monthIdx) => {
                        const isSelected =
                            parsed?.year === viewYear && parsed?.month === monthIdx;
                        const isCurrent =
                            viewYear === todayYear && monthIdx === todayMonth;

                        return (
                            <button
                                key={monthLabel}
                                type="button"
                                onClick={() => {
                                    setViewMonth(monthIdx);
                                    setView("days");
                                }}
                                className={cn(
                                    "h-9 rounded-[var(--radius-md)] text-xs font-medium transition-colors cursor-pointer",
                                    isSelected
                                        ? "bg-surface-inverted text-ink-inverted"
                                        : isCurrent
                                            ? "border border-border-strong text-ink-primary hover:bg-surface-subtle"
                                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
                                )}
                            >
                                {monthLabel}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Years view */}
            {view === "years" && (
                <div className="grid grid-cols-3 gap-1.5">
                    {years.map((year) => {
                        const isSelected = parsed?.year === year;
                        const isCurrent = year === todayYear;

                        return (
                            <button
                                key={year}
                                type="button"
                                onClick={() => {
                                    setViewYear(year);
                                    setView("months");
                                }}
                                className={cn(
                                    "h-9 rounded-[var(--radius-md)] text-xs font-medium tabular-nums transition-colors cursor-pointer",
                                    isSelected
                                        ? "bg-surface-inverted text-ink-inverted"
                                        : isCurrent
                                            ? "border border-border-strong text-ink-primary hover:bg-surface-subtle"
                                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
                                )}
                            >
                                {year}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Footer actions */}
            <div className="flex items-center justify-between border-t border-border-subtle pt-2.5">
                <button
                    type="button"
                    onClick={() => selectDate(todayYear, todayMonth, todayDay)}
                    className="rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    Today
                </button>

                {!required && value && (
                    <button
                        type="button"
                        onClick={() => {
                            onChange("");
                            setOpen(false);
                        }}
                        className="rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                    >
                        Clear
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <PickerShell
            id={id}
            label={label}
            helperText={helperText}
            error={error}
            required={required}
            disabled={disabled}
            clearable={!required}
            displayValue={formatDateDisplay(value)}
            placeholder={placeholder}
            open={open}
            onOpenChange={handleOpenChange}
            onClear={() => onChange("")}
            containerClassName={containerClassName}
            popoverAriaLabel={`Choose ${label ?? "date"}`}
            popoverContent={popoverContent}
        />
    );
}

/* ============================================================================
   PartialDatePicker — Flexible YYYY / YYYY-MM / YYYY-MM-DD selection
   ============================================================================ */

export interface PartialDatePickerProps {
    id?: string;
    label?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    helperText?: string;
    error?: string;
    required?: boolean;
    disabled?: boolean;
    containerClassName?: string;
}

type PartialPickerView = "years" | "months" | "days";

export function PartialDatePicker({
                                      id,
                                      label,
                                      value,
                                      onChange,
                                      placeholder = "Year, month, or date",
                                      helperText,
                                      error,
                                      required = false,
                                      disabled = false,
                                      containerClassName,
                                  }: PartialDatePickerProps) {
    const now = new Date();
    const todayYear = now.getFullYear();
    const todayMonth = now.getMonth();
    const todayDay = now.getDate();

    const parsed = useMemo(() => parsePartialDateValue(value), [value]);
    const [open, setOpen] = useState(false);
    const [view, setView] = useState<PartialPickerView>("days");
    const [viewYear, setViewYear] = useState<number>(parsed?.year ?? todayYear);
    const [viewMonth, setViewMonth] = useState<number>(
        parsed && parsed.precision !== "year" ? parsed.month : todayMonth,
    );
    const [decadeStart, setDecadeStart] = useState<number>(
        getDecadeStart(parsed?.year ?? todayYear),
    );

    function handleOpenChange(nextOpen: boolean) {
        if (nextOpen) {
            const targetYear = parsed?.year ?? todayYear;
            const targetMonth =
                parsed && parsed.precision !== "year" ? parsed.month : todayMonth;
            setView(
                parsed?.precision === "year"
                    ? "years"
                    : parsed?.precision === "month"
                        ? "months"
                        : "days",
            );
            setViewYear(targetYear);
            setViewMonth(targetMonth);
            setDecadeStart(getDecadeStart(targetYear));
        }
        setOpen(nextOpen);
    }

    function switchView(nextView: PartialPickerView) {
        if (nextView === "years") {
            setDecadeStart(getDecadeStart(viewYear));
        }
        setView(nextView);
    }

    function selectYear(year: number) {
        onChange(String(year));
        setViewYear(year);
        setView("months");
    }

    function selectMonth(year: number, monthIndex: number) {
        onChange(`${year}-${pad2(monthIndex + 1)}`);
        setViewYear(year);
        setViewMonth(monthIndex);
        setView("days");
    }

    function selectDay(year: number, monthIndex: number, day: number) {
        onChange(`${year}-${pad2(monthIndex + 1)}-${pad2(day)}`);
        setOpen(false);
    }

    function stepBackward() {
        if (view === "days") {
            if (viewMonth === 0) {
                setViewYear((y) => y - 1);
                setViewMonth(11);
            } else {
                setViewMonth((m) => m - 1);
            }
        } else if (view === "months") {
            setViewYear((y) => y - 1);
        } else {
            setDecadeStart((d) => d - 12);
        }
    }

    function stepForward() {
        if (view === "days") {
            if (viewMonth === 11) {
                setViewYear((y) => y + 1);
                setViewMonth(0);
            } else {
                setViewMonth((m) => m + 1);
            }
        } else if (view === "months") {
            setViewYear((y) => y + 1);
        } else {
            setDecadeStart((d) => d + 12);
        }
    }

    const cells = useMemo(
        () => buildCalendarGrid(viewYear, viewMonth),
        [viewYear, viewMonth],
    );
    const years = Array.from({length: 12}, (_, idx) => decadeStart + idx);

    const viewTabs: Array<{
        key: PartialPickerView;
        label: string;
        ariaLabel: string;
    }> = [
        {
            key: "years",
            label: parsed ? String(parsed.year) : "Year",
            ariaLabel: "Select year",
        },
        {
            key: "months",
            label:
                parsed && parsed.precision !== "year"
                    ? MONTHS_SHORT[parsed.month]
                    : "Month",
            ariaLabel: "Select month",
        },
        {
            key: "days",
            label: parsed?.precision === "day" ? String(parsed.day) : "Day",
            ariaLabel: "Select exact day",
        },
    ];

    const popoverContent = (
        <div className="space-y-3">
            {/* Step / precision bar: pick Year -> Month -> Day in one open session, or click Done after Year/Month */}
            <div
                role="tablist"
                aria-label="Date level"
                className="grid grid-cols-3 gap-1 rounded-[var(--radius-md)] border border-border-subtle bg-surface-elevated p-0.5"
            >
                {viewTabs.map((tab) => {
                    const active = view === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={tab.ariaLabel}
                            onClick={() => switchView(tab.key)}
                            className={cn(
                                "h-7 rounded-[var(--radius-sm)] px-2 text-[11px] font-medium tabular-nums transition-colors cursor-pointer",
                                active
                                    ? "bg-surface-inverted text-ink-inverted"
                                    : "text-ink-secondary hover:text-ink-primary",
                            )}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Header */}
            <div className="flex items-center justify-between gap-1">
                <button
                    type="button"
                    onClick={stepBackward}
                    aria-label="Previous"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    <CaretLeftIcon size={14} weight="bold" aria-hidden="true"/>
                </button>

                <div className="flex items-center gap-1">
                    {view === "days" && (
                        <>
                            <button
                                type="button"
                                onClick={() => switchView("months")}
                                className="rounded-[var(--radius-md)] px-2 py-1 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-subtle cursor-pointer"
                            >
                                {MONTHS_LONG[viewMonth]}
                            </button>
                            <button
                                type="button"
                                onClick={() => switchView("years")}
                                className="rounded-[var(--radius-md)] px-2 py-1 text-xs font-semibold tabular-nums text-ink-primary transition-colors hover:bg-surface-subtle cursor-pointer"
                            >
                                {viewYear}
                            </button>
                        </>
                    )}

                    {view === "months" && (
                        <button
                            type="button"
                            onClick={() => switchView("years")}
                            className="rounded-[var(--radius-md)] px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-primary transition-colors hover:bg-surface-subtle cursor-pointer"
                        >
                            {viewYear}
                        </button>
                    )}

                    {view === "years" && (
                        <span className="px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-primary">
                            {`${decadeStart} – ${decadeStart + 11}`}
                        </span>
                    )}
                </div>

                <button
                    type="button"
                    onClick={stepForward}
                    aria-label="Next"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    <CaretRightIcon size={14} weight="bold" aria-hidden="true"/>
                </button>
            </div>

            {/* Days view */}
            {view === "days" && (
                <div className="space-y-1">
                    <div className="grid grid-cols-7 gap-0.5 text-center">
                        {WEEKDAYS.map((weekday) => (
                            <span
                                key={weekday}
                                className="py-1 text-[10px] font-semibold text-ink-muted"
                            >
                                {weekday}
                            </span>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-0.5">
                        {cells.map((cell) => {
                            const isSelected =
                                parsed?.precision === "day" &&
                                parsed.year === cell.year &&
                                parsed.month === cell.month &&
                                parsed.day === cell.day;
                            const isToday =
                                cell.year === todayYear &&
                                cell.month === todayMonth &&
                                cell.day === todayDay;

                            return (
                                <button
                                    key={`${cell.year}-${cell.month}-${cell.day}`}
                                    type="button"
                                    onClick={() => selectDay(cell.year, cell.month, cell.day)}
                                    className={cn(
                                        "flex h-8 w-full items-center justify-center rounded-[var(--radius-md)] text-xs tabular-nums transition-colors cursor-pointer",
                                        isSelected
                                            ? "bg-surface-inverted font-semibold text-ink-inverted"
                                            : isToday
                                                ? "border border-border-strong font-semibold text-ink-primary hover:bg-surface-subtle"
                                                : cell.inCurrentMonth
                                                    ? "text-ink-primary hover:bg-surface-subtle"
                                                    : "text-ink-placeholder hover:bg-surface-subtle hover:text-ink-secondary",
                                    )}
                                >
                                    {cell.day}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Months view */}
            {view === "months" && (
                <div className="grid grid-cols-3 gap-1.5">
                    {MONTHS_SHORT.map((monthLabel, monthIdx) => {
                        const isSelected =
                            parsed !== null &&
                            parsed.precision !== "year" &&
                            parsed.year === viewYear &&
                            parsed.month === monthIdx;
                        const isCurrent =
                            viewYear === todayYear && monthIdx === todayMonth;

                        return (
                            <button
                                key={monthLabel}
                                type="button"
                                onClick={() => selectMonth(viewYear, monthIdx)}
                                className={cn(
                                    "h-9 rounded-[var(--radius-md)] text-xs font-medium transition-colors cursor-pointer",
                                    isSelected
                                        ? "bg-surface-inverted text-ink-inverted"
                                        : isCurrent
                                            ? "border border-border-strong text-ink-primary hover:bg-surface-subtle"
                                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
                                )}
                            >
                                {monthLabel}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Years view */}
            {view === "years" && (
                <div className="grid grid-cols-3 gap-1.5">
                    {years.map((year) => {
                        const isSelected = parsed?.year === year;
                        const isCurrent = year === todayYear;

                        return (
                            <button
                                key={year}
                                type="button"
                                onClick={() => selectYear(year)}
                                className={cn(
                                    "h-9 rounded-[var(--radius-md)] text-xs font-medium tabular-nums transition-colors cursor-pointer",
                                    isSelected
                                        ? "bg-surface-inverted text-ink-inverted"
                                        : isCurrent
                                            ? "border border-border-strong text-ink-primary hover:bg-surface-subtle"
                                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
                                )}
                            >
                                {year}
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Footer actions */}
            <div className="flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
                <button
                    type="button"
                    onClick={() => {
                        if (view === "years") {
                            selectYear(todayYear);
                        } else if (view === "months") {
                            selectMonth(todayYear, todayMonth);
                        } else {
                            selectDay(todayYear, todayMonth, todayDay);
                        }
                    }}
                    className="rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                >
                    {view === "years"
                        ? "This year"
                        : view === "months"
                            ? "This month"
                            : "Today"}
                </button>

                <div className="flex items-center gap-1.5">
                    {!required && value && (
                        <button
                            type="button"
                            onClick={() => {
                                onChange("");
                                setOpen(false);
                            }}
                            className="rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                        >
                            Clear
                        </button>
                    )}

                    {value && (
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="rounded-[var(--radius-sm)] bg-surface-inverted px-2.5 py-1 text-[11px] font-medium text-ink-inverted transition-opacity hover:opacity-90 cursor-pointer"
                        >
                            Done
                        </button>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <PickerShell
            id={id}
            label={label}
            helperText={helperText}
            error={error}
            required={required}
            disabled={disabled}
            clearable={!required}
            displayValue={formatPartialDateDisplay(value)}
            placeholder={placeholder}
            open={open}
            onOpenChange={handleOpenChange}
            onClear={() => onChange("")}
            containerClassName={containerClassName}
            popoverAriaLabel={`Choose ${label ?? "date"}`}
            popoverContent={popoverContent}
        />
    );
}
