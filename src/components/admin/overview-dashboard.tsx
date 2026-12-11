"use client";

import {useState} from "react";
import Link from "next/link";
import {
    ArrowRightIcon,
    CameraIcon,
    EnvelopeSimpleIcon,
    FolderSimpleIcon,
    SlidersHorizontalIcon,
} from "@phosphor-icons/react";
import {Card, CardContent, VisibilityToggle} from "@/components/ui";
import {toggleSectionVisibilityAction} from "@/lib/actions/admin";
import {cn} from "@/lib/cn";
import {formatCaptureDate} from "@/lib/formatters";
import type {
    AdminOverviewStats,
    ContactMessage,
    SectionKey,
    SiteSection,
} from "@/types/portfolio";

const SECTION_LABELS: Record<SectionKey, string> = {
    hero: "Hero",
    experience: "Experience",
    education: "Education",
    projects: "Projects",
    photography: "Photography",
    achievements: "Achievements",
    contact: "Contact",
};

interface OverviewDashboardProps {
    stats: AdminOverviewStats;
    initialSections: SiteSection[];
    recentMessages: ContactMessage[];
}

export function OverviewDashboard({
                                      stats,
                                      initialSections,
                                      recentMessages,
                                  }: OverviewDashboardProps) {
    const [sections, setSections] = useState<SiteSection[]>(initialSections);

    const visibleSectionsCount = sections.filter(
        (section) => section.isVisible,
    ).length;

    async function handleToggleSection(key: SectionKey, nextVisible: boolean) {
        const previous = sections;
        setSections((prev) =>
            prev.map((section) =>
                section.key === key ? {...section, isVisible: nextVisible} : section,
            ),
        );

        const result = await toggleSectionVisibilityAction(key, nextVisible);
        if (!result.ok) {
            setSections(previous);
        }
    }

    const summaryCards = [
        {
            label: "Active Sections",
            value: `${visibleSectionsCount} / ${sections.length}`,
            detail: "Publicly visible on homepage",
            href: null as string | null,
            icon: SlidersHorizontalIcon,
        },
        {
            label: "Projects",
            value: String(stats.projectsCount),
            detail: `${stats.featuredProjectsCount} featured on homepage`,
            href: "/admin/projects",
            icon: FolderSimpleIcon,
        },
        {
            label: "Photographs",
            value: String(stats.photosCount),
            detail: `${stats.featuredPhotosCount} featured on homepage`,
            href: "/admin/photography",
            icon: CameraIcon,
        },
        {
            label: "Unread Messages",
            value: String(stats.unreadMessagesCount),
            detail: `${stats.totalMessagesCount} total submissions`,
            href: "/admin/messages",
            icon: EnvelopeSimpleIcon,
        },
    ];

    return (
        <div className="space-y-6">
            {/* Content summary */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => {
                    const IconComponent = card.icon;
                    const cardInner = (
                        <Card interactive={Boolean(card.href)} className="h-full">
                            <CardContent className="flex h-full flex-col justify-between gap-4">
                                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-secondary">
                    {card.label}
                  </span>
                                    <IconComponent
                                        size={18}
                                        aria-hidden="true"
                                        className="text-ink-muted transition-colors group-hover:text-ink-primary"
                                    />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold tabular-nums text-ink-primary">
                                        {card.value}
                                    </p>
                                    <p className="mt-1 text-[11px] text-ink-muted">
                                        {card.detail}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    );

                    if (!card.href) {
                        return <div key={card.label}>{cardInner}</div>;
                    }

                    return (
                        <Link key={card.label} href={card.href} className="group block">
                            {cardInner}
                        </Link>
                    );
                })}
            </div>

            {/* Section Visibility & Recent Messages */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card>
                    <CardContent className="space-y-4">
                        <h2 className="text-sm font-bold text-ink-primary">
                            Section Visibility
                        </h2>

                        <ul className="divide-y divide-border-subtle">
                            {sections.map((section) => {
                                const label = SECTION_LABELS[section.key];

                                return (
                                    <li
                                        key={section.key}
                                        className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0 text-xs"
                                    >
                    <span
                        className={cn(
                            "font-medium transition-colors",
                            section.isVisible
                                ? "text-ink-primary"
                                : "text-ink-muted line-through decoration-border-default",
                        )}
                    >
                      {label}
                    </span>

                                        <VisibilityToggle
                                            visible={section.isVisible}
                                            onChange={(visible) =>
                                                handleToggleSection(section.key, visible)
                                            }
                                            itemName={`${label} section`}
                                        />
                                    </li>
                                );
                            })}
                        </ul>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-sm font-bold text-ink-primary">
                                Recent Contact Messages
                            </h2>
                            <Link
                                href="/admin/messages"
                                className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary hover:text-ink-primary"
                            >
                                <span>Open inbox</span>
                                <ArrowRightIcon size={12} weight="bold" aria-hidden="true"/>
                            </Link>
                        </div>

                        {recentMessages.length === 0 ? (
                            <p className="py-6 text-center text-xs text-ink-muted">
                                No contact submissions yet.
                            </p>
                        ) : (
                            <ul className="divide-y divide-border-subtle">
                                {recentMessages.map((msg) => (
                                    <li key={msg.id} className="py-3 first:pt-0 last:pb-0">
                                        <Link
                                            href="/admin/messages"
                                            className="block space-y-1 transition-opacity hover:opacity-80"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs font-semibold text-ink-primary">
                          {!msg.isRead && (
                              <span
                                  aria-label="Unread"
                                  className="h-2 w-2 shrink-0 rounded-full bg-status-error-solid"
                              />
                          )}
                            <span>{msg.name}</span>
                        </span>
                                                <span className="text-[11px] tabular-nums text-ink-muted">
                          {formatCaptureDate(msg.createdAt.slice(0, 10))}
                        </span>
                                            </div>
                                            <p className="line-clamp-1 text-xs text-ink-secondary">
                                                {msg.message}
                                            </p>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
