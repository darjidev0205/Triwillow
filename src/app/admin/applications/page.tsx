import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminApplicationsClient } from "@/components/admin/applications-client";

export default async function AdminApplicationsPage() {
  await requirePermission("applications.view");
  const admin = createAdminSupabaseClient();

  const { data } = await admin
    .from("applications")
    .select(
      "*, student:profiles(full_name, email), program:programs(title), domain:domains(name), campaign:recruitment_campaigns(campaign_name)"
    )
    .order("created_at", { ascending: false })
    .limit(150);

  const rows = (data ?? []).map((r) => ({
    ...r,
    student: r.student as unknown as { full_name: string; email: string } | null,
    program: r.program as unknown as { title: string } | null,
    domain: r.domain as unknown as { name: string } | null,
    campaign: r.campaign as unknown as { campaign_name: string } | null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Applications Review</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Shortlist, approve, waive fees, send expiring payment invitations, and inspect resumes.
        </p>
      </div>
      <AdminApplicationsClient rows={rows} />
    </div>
  );
}
