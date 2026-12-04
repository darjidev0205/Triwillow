import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminProjectBuilder } from "@/components/admin/admin-project-builder";

export default async function AdminEditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("projects.manage");
  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const [{ data: project }, { data: domains }, { data: milestones }, { data: resources }] =
    await Promise.all([
      admin.from("projects").select("*").eq("id", id).maybeSingle(),
      admin
        .from("domains")
        .select("id, name, slug")
        .is("deleted_at", null)
        .order("display_order", { ascending: true }),
      admin
        .from("project_milestones")
        .select("*")
        .eq("project_id", id)
        .order("display_order", { ascending: true }),
      admin
        .from("project_resources")
        .select("*")
        .eq("project_id", id)
        .order("display_order", { ascending: true }),
    ]);

  if (!project) {
    return <div className="p-8 text-white">Project not found.</div>;
  }

  return (
    <AdminProjectBuilder
      domains={domains ?? []}
      initial={{
        id: project.id,
        domain_id: project.domain_id,
        code: project.code,
        title: project.title,
        short_description: project.short_description ?? "",
        overview: project.overview,
        problem_statement: project.overview,
        difficulty: project.difficulty,
        estimated_hours: project.estimated_hours,
        tech_stack: Array.isArray(project.tech_stack) ? project.tech_stack : [],
        learning_objectives: [],
        required_features: [],
        advanced_challenges: [],
        expected_deliverables: [],
        is_mandatory_default: Boolean(project.is_mandatory_default),
        is_featured: Boolean(project.is_featured),
        is_recommended: Boolean(project.is_recommended),
        is_published: Boolean(project.is_published),
        milestones: (milestones ?? []).map((m) => ({
          title: m.title,
          description: m.description ?? "",
          phase_label: m.phase_label ?? "Development",
          estimated_hours: Number(m.estimated_hours) || 2,
        })),
        resources: (resources ?? []).map((r) => ({
          title: r.title,
          url: r.url,
          category: r.category,
          description: r.description ?? "",
        })),
        rubrics: [],
      }}
    />
  );
}
