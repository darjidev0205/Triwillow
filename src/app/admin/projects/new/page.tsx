import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminProjectBuilder } from "@/components/admin/admin-project-builder";

export default async function AdminNewProjectPage() {
  await requirePermission("projects.manage");
  const admin = createAdminSupabaseClient();

  const { data: domains } = await admin
    .from("domains")
    .select("id, name, slug")
    .is("deleted_at", null)
    .order("display_order", { ascending: true });

  const domList = domains ?? [];

  return (
    <AdminProjectBuilder
      domains={domList}
      initial={{
        domain_id: domList[0]?.id ?? "",
        code: "",
        title: "",
        short_description: "",
        overview: "",
        problem_statement: "",
        difficulty: "intermediate",
        estimated_hours: 12,
        tech_stack: [],
        learning_objectives: [],
        required_features: [],
        advanced_challenges: [],
        expected_deliverables: [
          "Public or reviewer-accessible source repository",
          "Deployed demo URL or walkthrough",
          "Structured README documentation",
        ],
        is_mandatory_default: false,
        is_featured: false,
        is_recommended: false,
        is_published: false,
        milestones: [
          { title: "Research & Setup", description: "Initialize repo and architecture.", phase_label: "Planning", estimated_hours: 2 },
          { title: "Core Implementation", description: "Build main features.", phase_label: "Development", estimated_hours: 6 },
          { title: "Testing & Documentation", description: "Verify edge cases and write README.", phase_label: "Delivery", estimated_hours: 4 },
        ],
        resources: [],
        rubrics: [
          { criterion: "Functional Completeness", description: "All mandatory features work reliably.", max_points: 40, weight_percentage: 40 },
          { criterion: "Code Quality & Architecture", description: "Modular, clean, validated code.", max_points: 30, weight_percentage: 30 },
          { criterion: "Documentation & Deliverables", description: "Clear setup and demo.", max_points: 30, weight_percentage: 30 },
        ],
      }}
    />
  );
}
