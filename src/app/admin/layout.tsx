import type { Metadata } from "next";
import { requireAdminUser, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { PortalShell } from "@/components/layout/portal-shell";
import { adminSidebarItems } from "@/config/navigation";

export const metadata: Metadata = {
  title: "Admin Portal",
  robots: { index: false, follow: false },
};

export default async function AdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAdminUser();
  const admin = createAdminSupabaseClient();

  const { count: unreadCount } = await admin
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId)
    .eq("is_read", false);

  const permittedItems = adminSidebarItems.filter(
    (item) => !item.permission || hasPermission(ctx, item.permission)
  );

  return (
    <PortalShell
      portalLabel="Admin Portal"
      navItems={permittedItems}
      userName={ctx.profile.full_name}
      userSubtitle={ctx.roles.join(", ") || "Administrator"}
      unreadCount={unreadCount ?? 0}
      notificationsHref="/admin/audit-logs"
    >
      {children}
    </PortalShell>
  );
}
