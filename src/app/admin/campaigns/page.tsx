import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { brandConfig } from "@/config/brand";
import { AdminCampaignsClient } from "@/components/admin/campaigns-client";

export default async function AdminCampaignsPage() {
  await requirePermission("programs.manage");
  const admin = createAdminSupabaseClient();

  const [{ data: campaigns }, { data: programs }, { data: domains }] = await Promise.all([
    admin.from("recruitment_campaigns").select("*, program:programs(title)").order("created_at", { ascending: false }),
    admin.from("programs").select("id, title").is("deleted_at", null).order("title", { ascending: true }),
    admin.from("domains").select("id, name").is("deleted_at", null).order("name", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Hiring Campaigns</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Generate private, token-gated campaign application links for external distribution.
        </p>
      </div>
      <AdminCampaignsClient
        campaigns={(campaigns ?? []).map((c) => ({
          ...c,
          program: c.program as unknown as { title: string } | null,
        }))}
        programs={programs ?? []}
        domains={domains ?? []}
        applyBaseUrl={brandConfig.urls.apply}
      />
    </div>
  );
}
