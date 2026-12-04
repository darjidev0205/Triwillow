import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminCatalogManager } from "@/components/admin/catalog-manager-client";

export default async function AdminServicesPage() {
  await requirePermission("services.manage");
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("services")
    .select("*")
    .is("deleted_at", null)
    .order("display_order", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Services Manager</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Add, edit, publish, or unpublish public agency services dynamically without code changes.
        </p>
      </div>
      <AdminCatalogManager
        resource="services"
        titleKey="title"
        subtitleKey="short_description"
        items={data ?? []}
        fields={[
          { key: "title", label: "Service Title", type: "text", required: true },
          { key: "short_description", label: "Short Description", type: "text", required: true },
          { key: "overview", label: "Detailed Overview", type: "textarea", required: true },
          { key: "accent_color", label: "Accent Hex (#4285F4)", type: "text", defaultValue: "#4285F4" },
          { key: "display_order", label: "Display Order", type: "number", defaultValue: 15 },
          { key: "is_published", label: "Published", type: "checkbox", defaultValue: true },
        ]}
      />
    </div>
  );
}
