"use client";

import {useMemo, useState} from "react";
import {useRouter} from "next/navigation";
import {
    EnvelopeOpenIcon,
    EnvelopeSimpleIcon,
    PaperPlaneRightIcon,
    TrashIcon,
} from "@phosphor-icons/react";
import {
    Badge,
    Button,
    Card,
    CardContent,
    ConfirmDialog,
    EmptyState,
} from "@/components/ui";
import {
    deleteContactMessageAction,
    setContactMessageReadAction,
} from "@/lib/actions/admin";
import {cn} from "@/lib/cn";
import {formatCaptureDate} from "@/lib/formatters";
import type {ContactMessage} from "@/types/portfolio";

type MessageFilter = "all" | "unread" | "read";

function formatMessageTimestamp(isoTimestamp: string): string {
    const datePart = isoTimestamp.slice(0, 10);
    const timePart = isoTimestamp.slice(11, 16);
    return `${formatCaptureDate(datePart)} · ${timePart} UTC`;
}

export function MessagesManager({
                                    initialMessages,
                                }: {
    initialMessages: ContactMessage[];
}) {
    const router = useRouter();
    const [messages, setMessages] = useState<ContactMessage[]>(initialMessages);
    const [filter, setFilter] = useState<MessageFilter>("all");
    const [selectedId, setSelectedId] = useState<string | null>(
        initialMessages[0]?.id ?? null,
    );
    const [deletingMessage, setDeletingMessage] = useState<ContactMessage | null>(
        null,
    );
    const [isDeleting, setIsDeleting] = useState(false);

    const sortedMessages = useMemo(
        () =>
            [...messages].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        [messages],
    );

    const filteredMessages = useMemo(() => {
        if (filter === "unread") {
            return sortedMessages.filter((item) => !item.isRead);
        }
        if (filter === "read") {
            return sortedMessages.filter((item) => item.isRead);
        }
        return sortedMessages;
    }, [filter, sortedMessages]);

    const unreadCount = useMemo(
        () => messages.filter((item) => !item.isRead).length,
        [messages],
    );

    const selectedMessage = useMemo(
        () =>
            filteredMessages.find((item) => item.id === selectedId) ??
            filteredMessages[0] ??
            null,
        [filteredMessages, selectedId],
    );

    async function selectMessage(message: ContactMessage) {
        setSelectedId(message.id);
        if (!message.isRead) {
            const previous = messages;
            setMessages((prev) =>
                prev.map((item) =>
                    item.id === message.id ? {...item, isRead: true} : item,
                ),
            );
            const result = await setContactMessageReadAction(message.id, true);
            if (!result.ok) {
                setMessages(previous);
            } else {
                router.refresh();
            }
        }
    }

    async function toggleReadState(message: ContactMessage) {
        const nextRead = !message.isRead;
        const previous = messages;
        setMessages((prev) =>
            prev.map((item) =>
                item.id === message.id ? {...item, isRead: nextRead} : item,
            ),
        );
        const result = await setContactMessageReadAction(message.id, nextRead);
        if (!result.ok) {
            setMessages(previous);
        } else {
            router.refresh();
        }
    }

    async function confirmDelete() {
        if (!deletingMessage || isDeleting) return;
        setIsDeleting(true);
        try {
            const targetId = deletingMessage.id;
            const result = await deleteContactMessageAction(targetId);
            if (result.ok) {
                setMessages((prev) =>
                    prev.filter((item) => item.id !== targetId),
                );
                setDeletingMessage(null);
                router.refresh();
            }
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div className="space-y-5">
            {/* Filter tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                    role="tablist"
                    aria-label="Filter contact messages"
                    className="inline-flex rounded-[var(--radius-md)] border border-border-default bg-surface-page p-0.5"
                >
                    {(
                        [
                            {key: "all", label: `All (${messages.length})`},
                            {key: "unread", label: `Unread (${unreadCount})`},
                            {
                                key: "read",
                                label: `Read (${messages.length - unreadCount})`,
                            },
                        ] as const
                    ).map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={filter === tab.key}
                            onClick={() => setFilter(tab.key)}
                            className={cn(
                                "rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                                filter === tab.key
                                    ? "bg-surface-inverted text-ink-inverted"
                                    : "text-ink-secondary hover:text-ink-primary",
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {filteredMessages.length === 0 ? (
                <EmptyState
                    icon={<EnvelopeSimpleIcon size={20}/>}
                    title="No messages in this view"
                    description={
                        filter === "unread"
                            ? "You're all caught up — no unread contact submissions."
                            : "Submitted contact form messages will appear here."
                    }
                />
            ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
                    {/* Message list */}
                    <div className="space-y-2">
                        {filteredMessages.map((message) => {
                            const isSelected = selectedMessage?.id === message.id;

                            return (
                                <button
                                    key={message.id}
                                    type="button"
                                    onClick={() => selectMessage(message)}
                                    className={cn(
                                        "w-full rounded-[var(--radius-lg)] border p-3.5 text-left transition-colors cursor-pointer",
                                        isSelected
                                            ? "border-border-strong bg-surface-page shadow-[var(--shadow-xs)]"
                                            : "border-border-subtle bg-surface-page/70 hover:border-border-default hover:bg-surface-page",
                                    )}
                                >
                                    <div className="flex items-start justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      {!message.isRead && (
                          <span
                              aria-label="Unread"
                              className="h-2 w-2 shrink-0 rounded-full bg-status-error-solid"
                          />
                      )}
                        <span
                            className={cn(
                                "truncate text-xs",
                                message.isRead
                                    ? "font-medium text-ink-secondary"
                                    : "font-bold text-ink-primary",
                            )}
                        >
                        {message.name}
                      </span>
                    </span>

                                        <span className="shrink-0 text-[10px] tabular-nums text-ink-muted">
                      {formatCaptureDate(message.createdAt.slice(0, 10))}
                    </span>
                                    </div>

                                    <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                                        {message.email}
                                    </p>
                                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                                        {message.message}
                                    </p>
                                </button>
                            );
                        })}
                    </div>

                    {/* Message detail pane */}
                    {selectedMessage && (
                        <Card className="h-fit">
                            <CardContent className="space-y-5">
                                <div
                                    className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-4 sm:flex-row sm:items-start">
                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h2 className="text-base font-bold text-ink-primary">
                                                {selectedMessage.name}
                                            </h2>
                                            <Badge
                                                variant={selectedMessage.isRead ? "default" : "error"}
                                            >
                                                {selectedMessage.isRead ? "Read" : "Unread"}
                                            </Badge>
                                        </div>
                                        <p className="text-xs text-ink-secondary">
                                            {selectedMessage.email}
                                        </p>
                                        <p className="text-[11px] text-ink-muted">
                                            Received {formatMessageTimestamp(selectedMessage.createdAt)}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <Button
                                            variant="outline"
                                            size="xs"
                                            onClick={() => toggleReadState(selectedMessage)}
                                        >
                                            {selectedMessage.isRead ? (
                                                <>
                                                    <EnvelopeSimpleIcon size={13} aria-hidden="true"/>
                                                    <span>Mark unread</span>
                                                </>
                                            ) : (
                                                <>
                                                    <EnvelopeOpenIcon size={13} aria-hidden="true"/>
                                                    <span>Mark read</span>
                                                </>
                                            )}
                                        </Button>

                                        <Button
                                            variant="danger"
                                            size="xs"
                                            onClick={() => setDeletingMessage(selectedMessage)}
                                        >
                                            <TrashIcon size={13} aria-hidden="true"/>
                                            <span>Delete</span>
                                        </Button>
                                    </div>
                                </div>

                                <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink-primary">
                                    {selectedMessage.message}
                                </div>

                                <div className="border-t border-border-subtle pt-4">
                                    <a
                                        href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent(`Re: Message from ${selectedMessage.name}`)}`}
                                        className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-border-default bg-surface-page px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:border-border-strong hover:bg-surface-subtle"
                                    >
                                        <PaperPlaneRightIcon
                                            size={13}
                                            weight="fill"
                                            aria-hidden="true"
                                        />
                                        <span>Reply via email</span>
                                    </a>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            )}

            <ConfirmDialog
                open={deletingMessage !== null}
                onClose={() => setDeletingMessage(null)}
                onConfirm={confirmDelete}
                isLoading={isDeleting}
                title="Delete contact message?"
                description={`Permanently delete the message from "${deletingMessage?.name}"? This cannot be undone.`}
                confirmLabel="Delete message"
            />
        </div>
    );
}
