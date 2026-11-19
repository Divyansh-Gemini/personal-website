import {useId, type InputHTMLAttributes} from "react";
import {cn} from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    helperText?: string;
    error?: string;
    containerClassName?: string;
}

export function Input({
                          id,
                          label,
                          helperText,
                          error,
                          required,
                          className,
                          containerClassName,
                          ...props
                      }: InputProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const helperId = helperText && !error ? `${inputId}-helper` : undefined;
    const describedBy = errorId ?? helperId;

    return (
        <div className={cn("flex flex-col gap-1.5", containerClassName)}>
            {label && (
                <label
                    htmlFor={inputId}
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

            <input
                id={inputId}
                required={required}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                className={cn(
                    "h-10 w-full rounded-(--radius-md) border bg-surface-page px-3.5 text-sm text-ink-primary placeholder:text-ink-placeholder transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:ring-offset-1 focus:ring-offset-[var(--focus-ring-offset)] disabled:cursor-not-allowed disabled:opacity-60",
                    error
                        ? "border-status-error-border focus:border-status-error-ink"
                        : "border-border-default hover:border-border-strong focus:border-border-strong",
                    className,
                )}
                {...props}
            />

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
