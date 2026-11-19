import type {HTMLAttributes} from "react";
import {cn} from "@/lib/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    interactive?: boolean;
}

export function Card({
                         interactive = false,
                         className,
                         ...props
                     }: CardProps) {
    return (
        <div
            className={cn(
                "rounded-[var(--radius-xl)] border border-border-default bg-surface-page shadow-[var(--shadow-xs)]",
                interactive &&
                "transition-all duration-200 hover:border-border-strong hover:shadow-[var(--shadow-sm)]",
                className,
            )}
            {...props}
        />
    );
}

export function CardHeader({
                               className,
                               ...props
                           }: HTMLAttributes<HTMLDivElement>) {
    return <div className={cn("p-5 pb-0", className)} {...props} />;
}

export function CardContent({
                                className,
                                ...props
                            }: HTMLAttributes<HTMLDivElement>) {
    return <div className={cn("p-5", className)} {...props} />;
}

export function CardFooter({
                               className,
                               ...props
                           }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn("flex flex-wrap items-center gap-2 px-5 pb-5 pt-0", className)}
            {...props}
        />
    );
}
