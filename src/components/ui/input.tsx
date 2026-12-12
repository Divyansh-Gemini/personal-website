"use client";

import {useId, useRef, useState, type InputHTMLAttributes, type Ref} from "react";
import {EyeIcon, EyeSlashIcon, XIcon} from "@phosphor-icons/react";
import {cn} from "@/lib/cn";

const CLEARABLE_INPUT_TYPES = new Set([
    "text",
    "email",
    "url",
    "search",
    "tel",
    "number",
]);

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    helperText?: string;
    error?: string;
    clearable?: boolean;
    onClear?: () => void;
    containerClassName?: string;
    ref?: Ref<HTMLInputElement>;
}

export function Input({
                          id,
                          label,
                          helperText,
                          error,
                          required,
                          clearable,
                          onClear,
                          type,
                          value,
                          disabled,
                          readOnly,
                          onChange,
                          className,
                          containerClassName,
                          ref,
                          ...props
                      }: InputProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const helperId = helperText && !error ? `${inputId}-helper` : undefined;
    const describedBy = errorId ?? helperId;
    const innerRef = useRef<HTMLInputElement | null>(null);

    const normalizedType = (type ?? "text").toLowerCase();
    const isPassword = normalizedType === "password";
    const [showPassword, setShowPassword] = useState(false);
    const resolvedType = isPassword && showPassword ? "text" : type;
    const showPasswordToggle = isPassword && !disabled;

    const isClearable =
        clearable ??
        (!isPassword && CLEARABLE_INPUT_TYPES.has(normalizedType));
    const hasValue =
        (typeof value === "string" && value.length > 0) ||
        (typeof value === "number" && !Number.isNaN(value));
    const showClear =
        isClearable &&
        hasValue &&
        !disabled &&
        !readOnly &&
        Boolean(onClear || onChange);
    const hasTrailingAction = showClear || showPasswordToggle;

    function setRefs(node: HTMLInputElement | null) {
        innerRef.current = node;
        if (typeof ref === "function") {
            ref(node);
        } else if (ref && "current" in ref) {
            ref.current = node;
        }
    }

    function handleClear() {
        const input = innerRef.current;
        if (onClear) {
            onClear();
        } else if (input) {
            const valueSetter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype,
                "value",
            )?.set;
            valueSetter?.call(input, "");
            input.dispatchEvent(new Event("input", {bubbles: true}));
        }
        input?.focus();
    }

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

            <div className="relative">
                <input
                    ref={setRefs}
                    id={inputId}
                    type={resolvedType}
                    value={value}
                    disabled={disabled}
                    readOnly={readOnly}
                    onChange={onChange}
                    required={required}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy}
                    className={cn(
                        "h-10 w-full rounded-(--radius-md) border bg-surface-page pl-3.5 text-sm text-ink-primary placeholder:text-ink-placeholder transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] focus:ring-offset-1 focus:ring-offset-[var(--focus-ring-offset)] disabled:cursor-not-allowed disabled:opacity-60",
                        hasTrailingAction ? "pr-10" : "pr-3.5",
                        error
                            ? "border-status-error-border focus:border-status-error-ink"
                            : "border-border-default hover:border-border-strong focus:border-border-strong",
                        className,
                    )}
                    {...props}
                />

                {showPasswordToggle && (
                    <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        title={showPassword ? "Hide password" : "Show password"}
                        className="absolute top-1/2 right-2 -translate-y-1/2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
                    >
                        {showPassword ? (
                            <EyeSlashIcon size={15} weight="regular" aria-hidden="true"/>
                        ) : (
                            <EyeIcon size={15} weight="regular" aria-hidden="true"/>
                        )}
                    </button>
                )}

                {showClear && !showPasswordToggle && (
                    <button
                        type="button"
                        onClick={handleClear}
                        aria-label={label ? `Clear ${label}` : "Clear input"}
                        className="absolute top-1/2 right-2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)] cursor-pointer"
                    >
                        <XIcon size={12} weight="bold" aria-hidden="true"/>
                    </button>
                )}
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
