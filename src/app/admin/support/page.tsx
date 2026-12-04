import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { AdminSupportClient } from "@/components/admin/support-client";

export default async function AdminSupportPage() {
  await requirePermission("support.manage");
  const admin = createAdminSupabaseClient();

  const { data } = await admin
    .from("support_tickets")
    .select("*, student:profiles(full_name, email), messages:support_messages(id, message, is_internal, created_at)")
    .order("created_at", { ascending: false })
    .limit(100);

  const tickets = (data ?? []).map((t) => ({
    ...t,
    student: t.student as unknown as { full_name: string; email: string } | null,
    messages: (t.messages ?? []) as { id: string; message: string; is_internal: boolean; created_at: string }[],
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Support Tickets</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Respond to student issues, update ticket statuses, and maintain complete conversation logs.
        </p>
      </div>
      <AdminSupportClient tickets={tickets} />
    </div>
  );
}
