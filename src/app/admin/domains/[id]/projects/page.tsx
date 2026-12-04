import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminProjectsConsole } from "@/components/admin/admin-projects-console";

export default async function AdminDomainProjectsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("projects.manage");
  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const [{ data: projects }, { data: domains }] = await Promise.all([
    admin
      .from("projects")
      .select("*, domain:domains(name, accent_color)")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
    admin
      .from("domains")
      .select("id, name, accent_color")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
  ]);

  return (
    <AdminProjectsConsole
      projects={(projects ?? []).map((p) => ({
        ...p,
        domain: Array.isArray(p.domain) ? p.domain[0] : p.domain,
      }))}
      domains={domains ?? []}
      initialDomainId={id}
    />
  );
}
