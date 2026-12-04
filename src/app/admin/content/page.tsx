import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminCatalogManager } from "@/components/admin/catalog-manager-client";

export default async function AdminContentPage() {
  await requirePermission("content.manage");
  const admin = createAdminSupabaseClient();

  const [{ data: faqs }, { data: blogs }] = await Promise.all([
    admin.from("faqs").select("*").order("display_order", { ascending: true }),
    admin.from("blog_posts").select("*").order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">
          Website Content CMS
        </h1>
        <p className="mt-1 text-sm text-[#666666]">
          Publish FAQs and blog articles dynamically with sanitized rich content.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#171717]">FAQs</h2>
        <AdminCatalogManager
          resource="faqs"
          titleKey="question"
          subtitleKey="answer"
          items={faqs ?? []}
          fields={[
            {
              key: "category",
              label: "Category",
              type: "select",
              defaultValue: "general",
              options: [
                { value: "general", label: "General" },
                { value: "services", label: "Services" },
                { value: "internships", label: "Internships" },
                { value: "certificates", label: "Certificates" },
              ],
            },
            { key: "question", label: "Question", type: "text", required: true },
            { key: "answer", label: "Answer", type: "textarea", required: true },
            { key: "display_order", label: "Order", type: "number", defaultValue: 10 },
            { key: "is_published", label: "Published", type: "checkbox", defaultValue: true },
          ]}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#171717]">Blog Posts</h2>
        <AdminCatalogManager
          resource="blog_posts"
          titleKey="title"
          subtitleKey="excerpt"
          publishKey="status"
          items={blogs ?? []}
          fields={[
            { key: "title", label: "Article Title", type: "text", required: true },
            { key: "category", label: "Category", type: "text", defaultValue: "Engineering" },
            { key: "excerpt", label: "Excerpt", type: "text", required: true },
            { key: "content", label: "Article Body (HTML sanitized server-side)", type: "textarea", required: true },
            {
              key: "status",
              label: "Status",
              type: "select",
              defaultValue: "draft",
              options: [
                { value: "draft", label: "Draft" },
                { value: "published", label: "Published" },
              ],
            },
          ]}
        />
      </section>
    </div>
  );
}
