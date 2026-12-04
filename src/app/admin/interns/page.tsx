import { requirePermission, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  AdminInternsClient,
  type AuthorizedInternListItem,
} from "@/components/admin/interns-client";

export default async function AdminInternsPage() {
  const ctx = await requirePermission("students.view");
  const admin = createAdminSupabaseClient();

  const [{ data: interns }, { data: domains }] = await Promise.all([
    admin
      .from("authorized_interns")
      .select("*, domain:domains(id, name, accent_color)")
      .order("created_at", { ascending: false })
      .limit(400),
    admin
      .from("domains")
      .select("id, name")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
  ]);

  const rows: AuthorizedInternListItem[] = (interns ?? []).map((row) => {
    const dom = Array.isArray(row.domain) ? row.domain[0] : row.domain;
    const domTyped = dom as { name?: string; accent_color?: string } | null;
    return {
      id: row.id,
      intern_id: row.intern_id,
      full_name: row.full_name,
      email: row.email,
      phone: row.phone,
      assigned_domain_id: row.assigned_domain_id,
      domain_name: domTyped?.name ?? "Unassigned",
      domain_color: domTyped?.accent_color ?? "#4285F4",
      batch_name: row.batch_name,
      program_duration_days: row.program_duration_days,
      official_start_date: row.official_start_date,
      scheduled_end_date: row.scheduled_end_date,
      authorization_status: row.authorization_status,
      payment_required: row.payment_required,
      payment_status: row.payment_status,
      invitation_status: row.invitation_status,
      activated_at: row.activated_at,
      last_login_at: row.last_login_at,
      created_at: row.created_at,
    };
  });

  return (
    <AdminInternsClient
      interns={rows}
      domains={domains ?? []}
      canManage={hasPermission(ctx, "students.manage")}
    />
  );
}
