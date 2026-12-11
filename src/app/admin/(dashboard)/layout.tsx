import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  getAdminSiteSettings,
  getAdminUnreadMessagesCount,
} from "@/lib/data/admin";
import { requireAdminOrRedirect } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdminOrRedirect();

  const [settings, unreadMessagesCount] = await Promise.all([
    getAdminSiteSettings(),
    getAdminUnreadMessagesCount(),
  ]);

  return (
    <AdminShell
      siteName={settings.name}
      unreadMessagesCount={unreadMessagesCount}
    >
      {children}
    </AdminShell>
  );
}
