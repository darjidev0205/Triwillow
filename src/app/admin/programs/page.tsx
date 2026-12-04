import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminCatalogManager } from "@/components/admin/catalog-manager-client";

export default async function AdminProgramsPage() {
  await requirePermission("programs.manage");
  const admin = createAdminSupabaseClient();
  const [{ data: programs }, { data: domains }] = await Promise.all([
    admin.from("programs").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
    admin.from("domains").select("id, name").is("deleted_at", null).order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Programs Configuration</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Configure credential types, passing scores, auto-approval, and program requirements.
        </p>
      </div>
      <AdminCatalogManager
        resource="programs"
        titleKey="title"
        subtitleKey="summary"
        items={programs ?? []}
        fields={[
          {
            key: "domain_id",
            label: "Domain",
            type: "select",
            defaultValue: domains?.[0]?.id ?? "",
            options: (domains ?? []).map((d) => ({ value: d.id, label: d.name })),
          },
          { key: "title", label: "Program Title", type: "text", required: true },
          { key: "summary", label: "Summary", type: "text", required: true },
          { key: "description", label: "Description", type: "textarea", required: true },
          {
            key: "credential_type",
            label: "Credential Type",
            type: "select",
            defaultValue: "project_training",
            options: [
              { value: "project_training", label: "Project-Based Training" },
              { value: "supervised_internship", label: "Supervised Internship" },
            ],
          },
          { key: "duration_days", label: "Duration (Days)", type: "number", defaultValue: 30, required: true },
          { key: "required_projects_count", label: "Required Projects", type: "number", defaultValue: 4, required: true },
          { key: "passing_score", label: "Passing Score (0-100)", type: "number", defaultValue: 60, required: true },
          { key: "auto_approve_applications", label: "Auto-approve applications", type: "checkbox", defaultValue: false },
          { key: "is_published", label: "Published", type: "checkbox", defaultValue: false },
        ]}
      />
    </div>
  );
}
