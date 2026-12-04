import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { PortalShell } from "@/components/layout/portal-shell";
import { studentSidebarItems } from "@/config/navigation";

export async function InternPortalShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireActiveInternContext();
  const admin = createAdminSupabaseClient();

  const { count: unreadCount } = await admin
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId)
    .eq("is_read", false);

  return (
    <PortalShell
      portalLabel="Intern Workspace"
      navItems={studentSidebarItems}
      userName={ctx.profile.full_name}
      userSubtitle={ctx.internId || "Authorized Intern"}
      unreadCount={unreadCount ?? 0}
      notificationsHref="/dashboard/notifications"
    >
      {children}
    </PortalShell>
  );
}
