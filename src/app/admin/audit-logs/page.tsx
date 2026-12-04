import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/utils";
import { Badge, EmptyState } from "@/components/ui/primitives";

export default async function AdminAuditLogsPage() {
  await requirePermission("audit.view");
  const admin = createAdminSupabaseClient();

  const { data: logs } = await admin
    .from("audit_logs")
    .select("*, actor:profiles(full_name, email)")
    .order("created_at", { ascending: false })
    .limit(150);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">
          Immutable Audit Logs
        </h1>
        <p className="mt-1 text-sm text-[#666666]">
          Append-only security and governance record. Updates and deletions are blocked at the
          database level.
        </p>
      </div>

      {!logs || logs.length === 0 ? (
        <EmptyState title="No audit events yet" description="Sensitive operations are logged here automatically." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Reason / Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {logs.map((log) => {
                const actor = log.actor as { full_name: string; email: string } | null;
                return (
                  <tr key={log.id}>
                    <td className="px-4 py-3 text-[#666666]">{formatDate(log.created_at)}</td>
                    <td className="px-4 py-3 font-medium text-[#171717]">
                      {actor?.full_name || "System"}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-[#171717]">{log.action}</td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{log.entity_type}</Badge>
                    </td>
                    <td className="px-4 py-3 text-[#666666]">
                      {log.reason || (log.updated_values ? JSON.stringify(log.updated_values).slice(0, 90) : "—")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
