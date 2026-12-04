import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AuthorizeInternForm } from "@/components/admin/authorize-intern-form";

export default async function AdminNewInternPage() {
  await requirePermission("students.manage");
  const admin = createAdminSupabaseClient();

  const { data: domains } = await admin
    .from("domains")
    .select("id, name, default_duration_days, accent_color, is_active")
    .is("deleted_at", null)
    .order("display_order", { ascending: true });

  const activeDomains = (domains ?? []).filter((d) => d.is_active !== false);

  return <AuthorizeInternForm domains={activeDomains} />;
}
