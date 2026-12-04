import type { Metadata } from "next";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { PortalShell } from "@/components/layout/portal-shell";
import { studentSidebarItems } from "@/config/navigation";

export const metadata: Metadata = {
  title: "Intern Portal",
  robots: { index: false, follow: false },
};

export default async function StudentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireActiveInternContext();
  let unreadCount = 0;

  if (isSupabaseAdminConfigured()) {
    const admin = createAdminSupabaseClient();
    const { count } = await admin
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ctx.userId)
      .eq("is_read", false);
    unreadCount = count ?? 0;
  }

  return (
    <PortalShell
      portalLabel="Intern Portal"
      navItems={studentSidebarItems}
      userName={ctx.profile.full_name}
      userSubtitle={ctx.internId ? `${ctx.internId} • ${ctx.profile.college || ctx.email}` : ctx.profile.college || ctx.email}
      unreadCount={unreadCount}
      notificationsHref="/dashboard/notifications"
    >
      {children}
    </PortalShell>
  );
}
