import type {ElementType, HTMLAttributes, ReactNode} from "react";
import {cn} from "@/lib/cn";

interface ContainerProps extends HTMLAttributes<HTMLElement> {
    as?: ElementType;
    size?: "default" | "wide";
    children: ReactNode;
}

export function Container({
                              as: Component = "div",
                              size = "default",
                              className,
                              children,
                              ...props
                          }: ContainerProps) {
    return (
        <Component
            className={cn(
                "mx-auto w-full",
                size === "wide"
                    ? "max-w-[var(--container-wide)] px-4 sm:px-6 lg:px-8"
                    : "max-w-[var(--container-max)] px-5 sm:px-8",
                className,
            )}
            {...props}
        >
            {children}
        </Component>
    );
}
