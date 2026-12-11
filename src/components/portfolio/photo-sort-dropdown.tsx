"use client";

import {
    SortAscendingIcon,
    SortDescendingIcon,
} from "@phosphor-icons/react";
import {Dropdown, type DropdownOption} from "@/components/ui/dropdown";
import type {PhotoDateSortOrder} from "@/lib/formatters";

const PHOTO_SORT_OPTIONS: ReadonlyArray<DropdownOption<PhotoDateSortOrder>> = [
    {
        value: "desc",
        label: "Latest first",
        icon: <SortDescendingIcon size={14} aria-hidden="true"/>,
    },
    {
        value: "asc",
        label: "Oldest first",
        icon: <SortAscendingIcon size={14} aria-hidden="true"/>,
    },
];

export interface PhotoSortDropdownProps {
    value: PhotoDateSortOrder;
    onChange: (value: PhotoDateSortOrder) => void;
    align?: "left" | "right";
    className?: string;
    menuClassName?: string;
}

export function PhotoSortDropdown({
                                      value,
                                      onChange,
                                      align = "right",
                                      className,
                                      menuClassName,
                                  }: PhotoSortDropdownProps) {
    return (
        <Dropdown
            value={value}
            options={PHOTO_SORT_OPTIONS}
            onChange={onChange}
            ariaLabel="Sort photographs by capture date"
            prefix={
                value === "desc" ? (
                    <SortDescendingIcon size={14} aria-hidden="true"/>
                ) : (
                    <SortAscendingIcon size={14} aria-hidden="true"/>
                )
            }
            align={align}
            className={className}
            menuClassName={menuClassName}
        />
    );
}
