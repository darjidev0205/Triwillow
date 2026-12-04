import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ActivityFeedClient } from "@/components/admin/activity-feed-client";

export default async function AdminActivityPage() {
  await requirePermission("audit.view");
  const admin = createAdminSupabaseClient();

  const [{ data: internActivity }, { data: adminAuditLogs }] = await Promise.all([
    admin
      .from("intern_activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(150),
    admin
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(150),
  ]);

  return (
    <ActivityFeedClient
      internActivity={internActivity ?? []}
      adminAuditLogs={adminAuditLogs ?? []}
    />
  );
}
