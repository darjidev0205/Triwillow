import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminEnquiriesClient } from "@/components/admin/enquiries-client";

export default async function AdminEnquiriesPage() {
  await requirePermission("enquiries.manage");
  const admin = createAdminSupabaseClient();

  const { data } = await admin
    .from("service_enquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Client Enquiries</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Track quotation requests, update pipeline statuses, add private notes, and export CSVs.
        </p>
      </div>
      <AdminEnquiriesClient rows={data ?? []} />
    </div>
  );
}
