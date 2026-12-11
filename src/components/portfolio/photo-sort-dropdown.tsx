"use client";

import {
    HeartIcon,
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
    {
        value: "most_liked",
        label: "Most liked",
        icon: <HeartIcon size={14} aria-hidden="true"/>,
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
    const prefixIcon =
        value === "most_liked" ? (
            <HeartIcon size={14} aria-hidden="true"/>
        ) : value === "asc" ? (
            <SortAscendingIcon size={14} aria-hidden="true"/>
        ) : (
            <SortDescendingIcon size={14} aria-hidden="true"/>
        );

    return (
        <Dropdown
            value={value}
            options={PHOTO_SORT_OPTIONS}
            onChange={onChange}
            ariaLabel="Sort photographs"
            prefix={prefixIcon}
            align={align}
            className={className}
            menuClassName={menuClassName}
        />
    );
}
