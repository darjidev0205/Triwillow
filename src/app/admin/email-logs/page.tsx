import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export default async function AdminEmailLogsPage() {
  await requirePermission("settings.manage");
  const admin = createAdminSupabaseClient();

  const { data: logs } = await admin
    .from("email_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(150);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">Email Delivery Logs</h1>
        <p className="mt-1 text-sm text-[#666666]">
          OTP, payment invitation, welcome, and transactional email delivery history.
        </p>
      </div>

      {!logs || logs.length === 0 ? (
        <EmptyState title="No email logs yet" description="Transactional email statuses are logged here automatically." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-3">Recipient</th>
                <th className="px-4 py-3">Template</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Message ID / SMTP Details</th>
                <th className="px-4 py-3">Sent At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {logs.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-3 font-medium text-[#171717]">{ev.recipient_email}</td>
                  <td className="px-4 py-3 font-mono">{ev.template_name}</td>
                  <td className="px-4 py-3 text-[#666666]">{ev.subject}</td>
                  <td className="px-4 py-3">
                    <Badge variant={ev.status === "sent" ? "green" : ev.status === "failed" ? "red" : "neutral"}>
                      {ev.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-[#666666]">
                    {ev.last_error ? (
                      <span className="font-medium text-[#DC2626]">{ev.last_error}</span>
                    ) : ev.provider_message_id ? (
                      <span className="font-mono text-[11px]">{ev.provider_message_id}</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#666666]">{formatDate(ev.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
