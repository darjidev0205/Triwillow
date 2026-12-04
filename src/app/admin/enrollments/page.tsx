import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminEnrollmentsClient } from "@/components/admin/enrollments-client";

export default async function AdminEnrollmentsPage() {
  await requirePermission("enrollments.view");
  const admin = createAdminSupabaseClient();

  const [{ data: enrollments }, { data: mentors }] = await Promise.all([
    admin
      .from("enrollments")
      .select(
        "*, student:profiles(full_name, email), program:programs(title), domain:domains(name), authorized_intern:authorized_interns(intern_id)"
      )
      .order("created_at", { ascending: false })
      .limit(150),
    admin
      .from("profiles")
      .select("id, full_name")
      .eq("account_type", "admin")
      .eq("account_status", "active"),
  ]);

  const rows = (enrollments ?? []).map((e) => ({
    ...e,
    student: e.student as unknown as { full_name: string; email: string } | null,
    program: e.program as unknown as { title: string } | null,
    domain: e.domain as unknown as { name: string } | null,
    authorized_intern: e.authorized_intern as unknown as { intern_id: string | null } | null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Enrollments & Timeline Governance
        </h1>
        <p className="mt-1 text-sm text-white/60">
          Track internship schedules, statuses (Pending Activation, Active, Paused, Completed, Expired), and mentor assignments.
        </p>
      </div>
      <AdminEnrollmentsClient enrollments={rows} mentors={mentors ?? []} />
    </div>
  );
}
