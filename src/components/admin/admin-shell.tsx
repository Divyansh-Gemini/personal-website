"use client";

import {useEffect, useState, type MouseEvent, type ReactNode} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {
    ArrowSquareOutIcon,
    BriefcaseIcon,
    CameraIcon,
    EnvelopeSimpleIcon,
    FolderSimpleIcon,
    GraduationCapIcon,
    ListIcon,
    SignOutIcon,
    SparkleIcon,
    SquaresFourIcon,
    TrophyIcon,
    UserCircleIcon,
    XIcon,
    type Icon,
} from "@phosphor-icons/react";
import {AdminTabSkeleton} from "@/components/admin/admin-loading-skeletons";
import {ThemeToggle} from "@/components/theme/theme-toggle";
import {signOutAdminAction} from "@/lib/actions/auth";
import {cn} from "@/lib/cn";

interface AdminNavItem {
    href: string;
    label: string;
    icon: Icon;
    exact?: boolean;
    badgeCount?: number;
}

interface AdminShellProps {
    siteName: string;
    unreadMessagesCount: number;
    children: ReactNode;
}

export function AdminShell({
                               siteName,
                               unreadMessagesCount,
                               children,
                           }: AdminShellProps) {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [navTransition, setNavTransition] = useState<{
        targetHref: string;
        fromPathname: string;
    } | null>(null);

    const pendingHref =
        navTransition &&
        navTransition.fromPathname === pathname &&
        navTransition.targetHref !== pathname
            ? navTransition.targetHref
            : null;

    const effectivePathname = pendingHref ?? pathname;

    const navGroups: Array<{ label: string; items: AdminNavItem[] }> = [
        {
            label: "Workspace",
            items: [
                {href: "/admin", label: "Overview", icon: SquaresFourIcon, exact: true},
                {
                    href: "/admin/messages",
                    label: "Messages",
                    icon: EnvelopeSimpleIcon,
                    badgeCount: unreadMessagesCount,
                },
            ],
        },
        {
            label: "Configuration",
            items: [
                {
                    href: "/admin/settings",
                    label: "Profile & Links",
                    icon: UserCircleIcon,
                },
                {href: "/admin/hero", label: "Hero", icon: SparkleIcon},
            ],
        },
        {
            label: "Portfolio Content",
            items: [
                {href: "/admin/experience", label: "Experience", icon: BriefcaseIcon},
                {
                    href: "/admin/education",
                    label: "Education",
                    icon: GraduationCapIcon,
                },
                {href: "/admin/projects", label: "Projects", icon: FolderSimpleIcon},
                {
                    href: "/admin/photography",
                    label: "Photography",
                    icon: CameraIcon,
                },
                {
                    href: "/admin/achievements",
                    label: "Achievements",
                    icon: TrophyIcon,
                },
            ],
        },
    ];

    useEffect(() => {
        if (!mobileOpen) return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setMobileOpen(false);
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [mobileOpen]);

    useEffect(() => {
        if (!pendingHref) return;

        function handlePopState() {
            setNavTransition(null);
        }

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, [pendingHref]);

    function handleNavClick(
        event: MouseEvent<HTMLAnchorElement>,
        href: string,
        onNavigate?: () => void,
    ) {
        onNavigate?.();

        if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
        ) {
            return;
        }

        if (href === pathname) {
            setNavTransition(null);
            return;
        }

        setNavTransition({targetHref: href, fromPathname: pathname});
    }

    function isActive(item: AdminNavItem): boolean {
        if (item.exact) {
            return effectivePathname === item.href;
        }
        return (
            effectivePathname === item.href ||
            effectivePathname.startsWith(`${item.href}/`)
        );
    }

    const activeNavItem = navGroups
        .flatMap((group) => group.items)
        .find((item) => isActive(item));

    function renderNavContent(onNavigate?: () => void) {
        return (
            <div className="flex h-full flex-col">
                {/* Brand header */}
                <div
                    className="flex h-[var(--header-height)] items-center justify-between border-b border-border-subtle px-5">
                    <Link
                        href="/admin"
                        onClick={(event) => handleNavClick(event, "/admin", onNavigate)}
                        className="min-w-0 truncate text-sm font-bold tracking-tight text-ink-primary"
                    >
                        {`{${siteName}}`}
                        <span className="ml-1.5 text-[11px] font-medium text-ink-muted">
              /admin
            </span>
                    </Link>

                    {onNavigate && (
                        <button
                            type="button"
                            onClick={onNavigate}
                            aria-label="Close navigation drawer"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary lg:hidden cursor-pointer"
                        >
                            <XIcon size={16} weight="bold" aria-hidden="true"/>
                        </button>
                    )}
                </div>

                {/* Navigation groups */}
                <nav
                    aria-label="Admin navigation"
                    className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
                >
                    {navGroups.map((group) => (
                        <div key={group.label}>
                            <p className="mb-2 px-2.5 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                                {group.label}
                            </p>
                            <ul className="space-y-0.5">
                                {group.items.map((item) => {
                                    const IconComponent = item.icon;
                                    const active = isActive(item);

                                    return (
                                        <li key={item.href}>
                                            <Link
                                                href={item.href}
                                                onClick={(event) =>
                                                    handleNavClick(event, item.href, onNavigate)
                                                }
                                                aria-current={active ? "page" : undefined}
                                                className={cn(
                                                    "flex items-center justify-between gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-xs font-medium transition-colors",
                                                    active
                                                        ? "bg-surface-inverted text-ink-inverted"
                                                        : "text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary",
                                                )}
                                            >
                                                <span className="flex min-w-0 items-center gap-2.5">
                                                    <IconComponent
                                                        size={16}
                                                        weight={active ? "fill" : "regular"}
                                                        aria-hidden="true"
                                                        className="shrink-0"
                                                    />
                                                    <span className="truncate">{item.label}</span>
                                                </span>

                                                {typeof item.badgeCount === "number" &&
                                                    item.badgeCount > 0 && (
                                                        <span
                                                            className={cn(
                                                                "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                                                                active
                                                                    ? "bg-status-error-solid text-white"
                                                                    : "border border-status-error-border bg-status-error-bg text-status-error-ink",
                                                            )}
                                                        >
                                                            {item.badgeCount}
                                                        </span>
                                                    )}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </nav>

                {/* Bottom utility actions */}
                <div className="space-y-1 border-t border-border-subtle p-3">
                    <Link
                        href="/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-[var(--radius-md)] px-2.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
                    >
                        <span>Public portfolio</span>
                        <ArrowSquareOutIcon size={14} aria-hidden="true"/>
                    </Link>

                    <form action={signOutAdminAction}>
                        <button
                            type="submit"
                            onClick={onNavigate}
                            className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-left text-xs font-medium text-ink-secondary transition-colors hover:bg-status-error-bg hover:text-status-error-ink cursor-pointer"
                        >
                            <SignOutIcon size={15} aria-hidden="true"/>
                            <span>Sign out</span>
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen bg-surface-elevated">
            {/* Desktop persistent sidebar */}
            <aside
                className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border-subtle bg-surface-page lg:block">
                {renderNavContent()}
            </aside>

            {/* Mobile slide-over navigation */}
            {mobileOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Admin navigation"
                    className="fixed inset-0 z-50 flex bg-[var(--surface-overlay)] backdrop-blur-[1px] lg:hidden"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            setMobileOpen(false);
                        }
                    }}
                >
                    <aside
                        className="h-full w-72 max-w-[85vw] border-r border-border-default bg-surface-page shadow-[var(--shadow-modal)]">
                        {renderNavContent(() => setMobileOpen(false))}
                    </aside>
                </div>
            )}

            {/* Main workspace column */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header
                    className="sticky top-0 z-30 flex h-[var(--header-height)] items-center justify-between gap-4 border-b border-border-subtle bg-surface-page/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Open admin navigation"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-border-subtle bg-surface-page text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary lg:hidden cursor-pointer"
                        >
                            <ListIcon size={18} weight="bold" aria-hidden="true"/>
                        </button>

                        <div className="flex min-w-0 items-center gap-2 text-xs">
                            <span className="hidden text-ink-muted sm:inline">Admin</span>
                            <span aria-hidden="true" className="hidden text-ink-muted sm:inline">
                /
              </span>
                            <span className="truncate font-semibold text-ink-primary">
                {activeNavItem?.label ?? "Dashboard"}
              </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <ThemeToggle/>
                    </div>
                </header>

                <main
                    id="admin-main-content"
                    className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
                >
                    {pendingHref ? <AdminTabSkeleton href={pendingHref}/> : children}
                </main>
            </div>
        </div>
    );
}
