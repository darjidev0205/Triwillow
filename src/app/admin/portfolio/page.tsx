import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminCatalogManager } from "@/components/admin/catalog-manager-client";

export default async function AdminPortfolioPage() {
  await requirePermission("portfolio.manage");
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("portfolio_projects")
    .select("*")
    .order("display_order", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Portfolio Case Studies</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Publish verified client case studies to `/projects` and the homepage.
        </p>
      </div>
      <AdminCatalogManager
        resource="portfolio_projects"
        titleKey="title"
        subtitleKey="category"
        items={data ?? []}
        fields={[
          { key: "title", label: "Project Title", type: "text", required: true },
          { key: "category", label: "Category (e.g. Web Application)", type: "text", required: true },
          { key: "summary", label: "Summary", type: "textarea", required: true },
          { key: "challenge", label: "Challenge", type: "textarea" },
          { key: "solution", label: "Solution", type: "textarea" },
          { key: "impact", label: "Impact", type: "text" },
          { key: "live_url", label: "Live URL", type: "text" },
          { key: "is_published", label: "Published", type: "checkbox", defaultValue: false },
        ]}
      />
    </div>
  );
}
