import type {Metadata} from "next";
import Link from "next/link";
import {ArrowLeftIcon} from "@phosphor-icons/react/ssr";
import {Card, CardContent} from "@/components/ui/card";
import {ThemeToggle} from "@/components/theme/theme-toggle";
import {AdminLoginForm} from "@/components/admin/login-form";
import {getSiteSettings} from "@/lib/data/portfolio";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Sign In",
};

export default async function AdminLoginPage() {
    const settings = await getSiteSettings();

    return (
        <div className="flex min-h-screen flex-col bg-surface-elevated">
            <header className="flex h-[var(--header-height)] items-center justify-between px-5 sm:px-8">
                <Link
                    href="/"
                    className="group inline-flex items-center gap-2 text-xs font-medium text-ink-secondary transition-colors hover:text-ink-primary"
                >
                    <ArrowLeftIcon
                        size={14}
                        weight="bold"
                        aria-hidden="true"
                        className="transition-transform duration-150 group-hover:-translate-x-0.5"
                    />
                    <span>Portfolio</span>
                </Link>

                <ThemeToggle/>
            </header>

            <main className="flex flex-1 items-center justify-center px-4 pb-16">
                <div className="w-full max-w-sm space-y-5">
                    <div className="space-y-1 text-center">
                        <p className="text-xs font-medium text-ink-muted">
                            {`{${settings.name}}`}
                        </p>
                        <h1 className="text-lg font-bold tracking-tight text-ink-primary">
                            Admin Sign In
                        </h1>
                    </div>

                    <Card>
                        <CardContent className="p-6">
                            <AdminLoginForm defaultEmail=""/>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
