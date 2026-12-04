import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  DomainsManagerClient,
  type AdminDomainItem,
} from "@/components/admin/domains-manager-client";

export default async function AdminDomainsPage() {
  await requirePermission("domains.manage");
  const admin = createAdminSupabaseClient();

  const [{ data: domains }, { data: interns }] = await Promise.all([
    admin
      .from("domains")
      .select("*")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
    admin.from("authorized_interns").select("assigned_domain_id"),
  ]);

  const counts: Record<string, number> = {};
  for (const row of interns ?? []) {
    if (row.assigned_domain_id) {
      counts[row.assigned_domain_id] = (counts[row.assigned_domain_id] ?? 0) + 1;
    }
  }

  const mapped: AdminDomainItem[] = (domains ?? []).map((d) => ({
    id: d.id,
    slug: d.slug,
    name: d.name,
    tagline: d.tagline,
    description: d.description,
    icon_name: d.icon_name,
    accent_color: d.accent_color,
    difficulty: d.difficulty,
    default_duration_days: d.default_duration_days,
    required_projects_count: d.required_projects_count,
    is_active: d.is_active ?? true,
    is_published: d.is_published,
    display_order: d.display_order,
    intern_count: counts[d.id] ?? 0,
  }));

  return <DomainsManagerClient domains={mapped} />;
}
