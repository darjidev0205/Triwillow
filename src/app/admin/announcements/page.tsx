import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminCatalogManager } from "@/components/admin/catalog-manager-client";

export default async function AdminAnnouncementsPage() {
  await requirePermission("announcements.manage");
  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from("announcements")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Announcements</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Broadcast official updates to students and portal users.
        </p>
      </div>
      <AdminCatalogManager
        resource="announcements"
        titleKey="title"
        subtitleKey="body"
        items={data ?? []}
        fields={[
          { key: "title", label: "Headline", type: "text", required: true },
          { key: "body", label: "Announcement Message", type: "textarea", required: true },
          {
            key: "audience",
            label: "Audience",
            type: "select",
            defaultValue: "students",
            options: [
              { value: "all", label: "All Users" },
              { value: "students", label: "Students" },
              { value: "admins", label: "Administrators" },
            ],
          },
          { key: "is_published", label: "Published", type: "checkbox", defaultValue: true },
        ]}
      />
    </div>
  );
}
