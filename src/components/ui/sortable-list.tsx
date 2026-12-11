"use client";

import {
    useCallback,
    useRef,
    useState,
    type ButtonHTMLAttributes,
    type DragEvent,
    type KeyboardEvent,
} from "react";
import {DotsSixVerticalIcon} from "@phosphor-icons/react";
import {cn} from "@/lib/cn";

export interface DropIndicator {
    id: string;
    position: "before" | "after";
}

interface UseDragReorderOptions<T> {
    items: T[];
    getId: (item: T) => string;
    onReorder: (nextItems: T[]) => void;
    /**
     * When true, the entire row can be dragged in addition to the handle.
     * Keep false for rows containing text inputs/selects so text selection stays natural.
     */
    dragWholeRow?: boolean;
    /**
     * Use "grid" for multi-column card grids so horizontal pointer position
     * and Left/Right arrow keys control drop placement naturally.
     */
    orientation?: "vertical" | "grid";
}

function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
    if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= list.length ||
        toIndex >= list.length
    ) {
        return list;
    }

    const next = [...list];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
}

export function useDragReorder<T>({
                                      items,
                                      getId,
                                      onReorder,
                                      dragWholeRow = false,
                                      orientation = "vertical",
                                  }: UseDragReorderOptions<T>) {
    const [draggedId, setDraggedId] = useState<string | null>(null);
    const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(
        null,
    );
    const rowRefs = useRef<Map<string, HTMLElement>>(new Map());
    const dropIndicatorRef = useRef<DropIndicator | null>(null);

    const setIndicator = useCallback((next: DropIndicator | null) => {
        dropIndicatorRef.current = next;
        setDropIndicator((prev) => {
            if (prev?.id === next?.id && prev?.position === next?.position) {
                return prev;
            }
            return next;
        });
    }, []);

    const resetDrag = useCallback(
        (id?: string) => {
            if (!dragWholeRow && id) {
                const el = rowRefs.current.get(id);
                if (el) el.draggable = false;
            }
            setDraggedId(null);
            setIndicator(null);
        },
        [dragWholeRow, setIndicator],
    );

    const commitDrop = useCallback(() => {
        const indicator = dropIndicatorRef.current;
        if (!draggedId || !indicator) {
            resetDrag(draggedId ?? undefined);
            return;
        }

        const fromIndex = items.findIndex((item) => getId(item) === draggedId);
        const targetIndex = items.findIndex((item) => getId(item) === indicator.id);

        if (fromIndex !== -1 && targetIndex !== -1) {
            let destination =
                indicator.position === "before" ? targetIndex : targetIndex + 1;
            if (fromIndex < destination) {
                destination -= 1;
            }
            if (destination !== fromIndex) {
                onReorder(reorderList(items, fromIndex, destination));
            }
        }

        resetDrag(draggedId);
    }, [draggedId, getId, items, onReorder, resetDrag]);

    const moveByKeyboard = useCallback(
        (index: number, direction: -1 | 1) => {
            const targetIndex = index + direction;
            if (targetIndex < 0 || targetIndex >= items.length) return;
            onReorder(reorderList(items, index, targetIndex));
        },
        [items, onReorder],
    );

    function getItemProps(id: string) {
        const isDragging = draggedId === id;
        const indicatorPosition =
            dropIndicator && dropIndicator.id === id && draggedId !== id
                ? dropIndicator.position
                : null;

        return {
            ref: (node: HTMLElement | null) => {
                if (node) {
                    rowRefs.current.set(id, node);
                } else {
                    rowRefs.current.delete(id);
                }
            },
            draggable: dragWholeRow,
            onDragStart: (event: DragEvent<HTMLElement>) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", id);
                setDraggedId(id);
            },
            onDragOver: (event: DragEvent<HTMLElement>) => {
                if (!draggedId || draggedId === id) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";

                const rect = event.currentTarget.getBoundingClientRect();
                const position: "before" | "after" =
                    orientation === "grid"
                        ? event.clientX < rect.left + rect.width / 2
                            ? "before"
                            : "after"
                        : event.clientY < rect.top + rect.height / 2
                            ? "before"
                            : "after";
                setIndicator({id, position});
            },
            onDrop: (event: DragEvent<HTMLElement>) => {
                event.preventDefault();
                event.stopPropagation();
                commitDrop();
            },
            onDragEnd: () => {
                resetDrag(id);
            },
            isDragging,
            indicatorPosition,
        };
    }

    function getHandleProps(id: string, index: number, label: string) {
        return {
            "aria-label": `Drag to reorder ${label}. Use arrow keys to move.`,
            onMouseDown: () => {
                if (!dragWholeRow) {
                    const el = rowRefs.current.get(id);
                    if (el) el.draggable = true;
                }
            },
            onMouseUp: () => {
                if (!dragWholeRow) {
                    const el = rowRefs.current.get(id);
                    if (el) el.draggable = false;
                }
            },
            onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
                if (
                    event.key === "ArrowUp" ||
                    (orientation === "grid" && event.key === "ArrowLeft")
                ) {
                    event.preventDefault();
                    moveByKeyboard(index, -1);
                } else if (
                    event.key === "ArrowDown" ||
                    (orientation === "grid" && event.key === "ArrowRight")
                ) {
                    event.preventDefault();
                    moveByKeyboard(index, 1);
                }
            },
        };
    }

    const containerProps = {
        onDragOver: (event: DragEvent<HTMLElement>) => {
            if (!draggedId) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
        },
        onDrop: (event: DragEvent<HTMLElement>) => {
            event.preventDefault();
            commitDrop();
        },
    };

    return {
        draggedId,
        containerProps,
        getItemProps,
        getHandleProps,
    };
}

export function DragHandle({
                               className,
                               ...props
                           }: ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            type="button"
            title="Drag to reorder"
            className={cn(
                "inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary cursor-grab active:cursor-grabbing",
                className,
            )}
            {...props}
        >
            <DotsSixVerticalIcon size={16} weight="bold" aria-hidden="true"/>
        </button>
    );
}
