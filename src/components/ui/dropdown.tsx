"use client";

import {
    useEffect,
    useId,
    useRef,
    useState,
    type KeyboardEvent,
    type ReactNode,
} from "react";
import {CaretDownIcon, CheckIcon} from "@phosphor-icons/react";
import {cn} from "@/lib/cn";

export interface DropdownOption<T extends string = string> {
    value: T;
    label: string;
    icon?: ReactNode;
}

export interface DropdownProps<T extends string = string> {
    value: T;
    options: ReadonlyArray<DropdownOption<T>>;
    onChange: (value: T) => void;
    ariaLabel?: string;
    prefix?: ReactNode;
    size?: "sm" | "md";
    align?: "left" | "right";
    disabled?: boolean;
    className?: string;
    menuClassName?: string;
}

const SIZE_CLASSES = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-3.5 text-sm",
} as const;

export function Dropdown<T extends string = string>({
                                                        value,
                                                        options,
                                                        onChange,
                                                        ariaLabel = "Select option",
                                                        prefix,
                                                        size = "sm",
                                                        align = "right",
                                                        disabled = false,
                                                        className,
                                                        menuClassName,
                                                    }: DropdownProps<T>) {
    const listboxId = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [open, setOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState<number>(() =>
        Math.max(
            0,
            options.findIndex((option) => option.value === value),
        ),
    );

    const selectedOption =
        options.find((option) => option.value === value) ?? options[0];

    useEffect(() => {
        if (!open) return;

        function handlePointerDown(event: MouseEvent) {
            const target = event.target as Node;
            if (containerRef.current?.contains(target)) {
                return;
            }
            setOpen(false);
        }

        function handleKeyDown(event: globalThis.KeyboardEvent) {
            if (event.key === "Escape") {
                event.preventDefault();
                setOpen(false);
                triggerRef.current?.focus();
            }
        }

        window.addEventListener("mousedown", handlePointerDown);
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("mousedown", handlePointerDown);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    function toggleOpen() {
        if (disabled) return;
        setOpen((prev) => {
            const next = !prev;
            if (next) {
                const idx = options.findIndex((option) => option.value === value);
                setHighlightedIndex(idx >= 0 ? idx : 0);
            }
            return next;
        });
    }

    function selectIndex(index: number) {
        const option = options[index];
        if (!option) return;
        onChange(option.value);
        setOpen(false);
        triggerRef.current?.focus();
    }

    function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        if (disabled || options.length === 0) return;

        if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!open) {
                const idx = options.findIndex((option) => option.value === value);
                setHighlightedIndex(idx >= 0 ? idx : 0);
                setOpen(true);
            } else {
                setHighlightedIndex((prev) => (prev + 1) % options.length);
            }
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) {
                const idx = options.findIndex((option) => option.value === value);
                setHighlightedIndex(idx >= 0 ? idx : options.length - 1);
                setOpen(true);
            } else {
                setHighlightedIndex(
                    (prev) => (prev - 1 + options.length) % options.length,
                );
            }
        } else if (event.key === "Home" && open) {
            event.preventDefault();
            setHighlightedIndex(0);
        } else if (event.key === "End" && open) {
            event.preventDefault();
            setHighlightedIndex(options.length - 1);
        } else if ((event.key === "Enter" || event.key === " ") && open) {
            event.preventDefault();
            selectIndex(highlightedIndex);
        }
    }

    return (
        <div ref={containerRef} className={cn("relative inline-block", className)}>
            <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                aria-label={ariaLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-controls={open ? listboxId : undefined}
                onClick={toggleOpen}
                onKeyDown={handleTriggerKeyDown}
                className={cn(
                    "inline-flex items-center justify-between gap-2 rounded-[var(--radius-md)] border bg-surface-page font-medium text-ink-primary transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:ring-offset-1 focus:ring-offset-[var(--focus-ring-offset)] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer",
                    open
                        ? "border-border-strong bg-surface-elevated"
                        : "border-border-default hover:border-border-strong hover:bg-surface-elevated",
                    SIZE_CLASSES[size],
                )}
            >
                <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                    {prefix && (
                        <span className="shrink-0 text-ink-secondary">{prefix}</span>
                    )}
                    <span className="truncate">{selectedOption?.label}</span>
                </span>
                <CaretDownIcon
                    size={12}
                    weight="bold"
                    aria-hidden="true"
                    className={cn(
                        "shrink-0 text-ink-muted transition-transform duration-150",
                        open && "rotate-180",
                    )}
                />
            </button>

            {open && (
                <div
                    id={listboxId}
                    role="listbox"
                    aria-label={ariaLabel}
                    className={cn(
                        "absolute top-[calc(100%+0.375rem)] z-40 min-w-[12rem] overflow-hidden rounded-[var(--radius-lg)] border border-border-default bg-surface-page p-1 shadow-[var(--shadow-modal)]",
                        align === "right" ? "right-0" : "left-0",
                        menuClassName,
                    )}
                >
                    {options.map((option, index) => {
                        const isSelected = option.value === value;
                        const isHighlighted = index === highlightedIndex;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setHighlightedIndex(index)}
                                onClick={() => selectIndex(index)}
                                className={cn(
                                    "flex w-full items-center justify-between gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                                    isSelected
                                        ? "bg-surface-elevated font-semibold text-ink-primary"
                                        : isHighlighted
                                            ? "bg-surface-subtle text-ink-primary"
                                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
                                )}
                            >
                                <span className="inline-flex min-w-0 items-center gap-2 truncate">
                                    {option.icon && (
                                        <span
                                            className={cn(
                                                "shrink-0",
                                                isSelected ? "text-ink-primary" : "text-ink-muted",
                                            )}
                                        >
                                            {option.icon}
                                        </span>
                                    )}
                                    <span className="truncate">{option.label}</span>
                                </span>
                                {isSelected && (
                                    <CheckIcon
                                        size={13}
                                        weight="bold"
                                        aria-hidden="true"
                                        className="shrink-0 text-ink-primary"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
