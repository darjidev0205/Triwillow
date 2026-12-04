import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState } from "@/components/ui/primitives";

export default async function AdminClientsPage() {
  await requirePermission("clients.manage");
  const admin = createAdminSupabaseClient();
  const { data: clients } = await admin
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Client Records</h1>
        <p className="mt-1 text-sm text-[#666666]">Business leads and active client accounts.</p>
      </div>
      {!clients || clients.length === 0 ? (
        <EmptyState title="No client records yet" description="Clients are created automatically from enquiries." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] text-xs uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {clients.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-semibold text-[#171717]">{c.full_name}</td>
                  <td className="px-4 py-3 text-xs text-[#666666]">{c.company_name || "—"}</td>
                  <td className="px-4 py-3 text-xs text-[#666666]">{c.email}</td>
                  <td className="px-4 py-3"><Badge variant="neutral" className="capitalize">{c.status}</Badge></td>
                  <td className="px-4 py-3 text-xs text-[#666666]">{formatDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
