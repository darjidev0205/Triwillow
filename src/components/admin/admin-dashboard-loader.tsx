import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  AdminPhase1Dashboard,
  type DashboardInternRow,
  type DashboardActivityRow,
} from "@/components/admin/admin-phase1-dashboard";

export async function AdminDashboardLoader() {
  await requirePermission("admin.dashboard.view");
  const admin = createAdminSupabaseClient();

  const [
    { data: interns },
    { data: domains },
    { data: activity },
    { data: certCounts },
    { count: auditLogsCount },
  ] = await Promise.all([
    admin
      .from("authorized_interns")
      .select(
        "id, intern_id, full_name, email, assigned_domain_id, batch_name, authorization_status, payment_status, invitation_status, program_duration_days, official_start_date, scheduled_end_date, created_at, domain:domains(name, accent_color)"
      )
      .order("created_at", { ascending: false })
      .limit(400),
    admin
      .from("domains")
      .select("id, name, accent_color, is_active")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
    admin
      .from("intern_activity_logs")
      .select("id, title, description, event_type, intern_id, actor_type, created_at")
      .order("created_at", { ascending: false })
      .limit(25),
    admin.from("certificates").select("status"),
    admin.from("audit_logs").select("id", { count: "exact", head: true }),
  ]);

  const mappedInterns: DashboardInternRow[] = (interns ?? []).map((row) => {
    const dom = Array.isArray(row.domain) ? row.domain[0] : row.domain;
    const domTyped = dom as { name?: string; accent_color?: string } | null;
    return {
      id: row.id,
      intern_id: row.intern_id,
      full_name: row.full_name,
      email: row.email,
      assigned_domain_id: row.assigned_domain_id,
      domain_name: domTyped?.name ?? "Unassigned",
      domain_color: domTyped?.accent_color ?? "#4285F4",
      batch_name: row.batch_name,
      authorization_status: row.authorization_status,
      payment_status: row.payment_status,
      invitation_status: row.invitation_status,
      program_duration_days: row.program_duration_days,
      official_start_date: row.official_start_date,
      scheduled_end_date: row.scheduled_end_date,
      created_at: row.created_at,
    };
  });

  const pendingCerts = (certCounts ?? []).filter((c) =>
    ["eligible", "pending_approval"].includes(c.status)
  ).length;
  const issuedCerts = (certCounts ?? []).filter((c) =>
    ["issued", "reissued"].includes(c.status)
  ).length;

  return (
    <AdminPhase1Dashboard
      interns={mappedInterns}
      domains={domains ?? []}
      recentActivity={(activity ?? []) as DashboardActivityRow[]}
      certificatesCount={{ pending: pendingCerts, issued: issuedCerts }}
      auditLogsCount={auditLogsCount ?? 0}
    />
  );
}
