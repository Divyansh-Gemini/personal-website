import {useId, type SelectHTMLAttributes} from "react";
import {CaretDownIcon} from "@phosphor-icons/react/ssr";
import {cn} from "@/lib/cn";

export interface SelectOption {
    value: string;
    label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    helperText?: string;
    error?: string;
    options: SelectOption[];
    containerClassName?: string;
}

export function Select({
                           id,
                           label,
                           helperText,
                           error,
                           required,
                           options,
                           className,
                           containerClassName,
                           ...props
                       }: SelectProps) {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const errorId = error ? `${selectId}-error` : undefined;
    const helperId = helperText && !error ? `${selectId}-helper` : undefined;
    const describedBy = errorId ?? helperId;

    return (
        <div className={cn("flex flex-col gap-1.5", containerClassName)}>
            {label && (
                <label
                    htmlFor={selectId}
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
                <select
                    id={selectId}
                    required={required}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy}
                    className={cn(
                        "h-10 w-full appearance-none rounded-[var(--radius-md)] border bg-surface-page pr-9 pl-3.5 text-sm text-ink-primary transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:ring-offset-1 focus:ring-offset-[var(--focus-ring-offset)] disabled:cursor-not-allowed disabled:opacity-60",
                        error
                            ? "border-status-error-border focus:border-status-error-ink"
                            : "border-border-default hover:border-border-strong focus:border-border-strong",
                        className,
                    )}
                    {...props}
                >
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>

                <CaretDownIcon
                    size={14}
                    weight="bold"
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted"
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
        </div>
    );
}
