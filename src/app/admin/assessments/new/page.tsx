import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminNewAssessmentClient } from "@/components/admin/admin-new-assessment-client";

export default async function AdminNewAssessmentPage() {
  await requirePermission("projects.manage");
  const admin = createAdminSupabaseClient();
  const { data: domains } = await admin.from("domains").select("id, name").order("name");
  return <AdminNewAssessmentClient domains={domains ?? []} />;
}
