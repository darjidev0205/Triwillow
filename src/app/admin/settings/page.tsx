import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { brandConfig } from "@/config/brand";
import { Badge } from "@/components/ui/primitives";
import { getCompanySettings } from "@/services/offer-letter-service";
import { getActiveEmailProvider } from "@/emails/send-email";
import { AdminDocumentsSettingsClient } from "@/components/admin/admin-documents-settings-client";

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage");
  const admin = createAdminSupabaseClient();

  const [{ data: emailEvents }, docSettings] = await Promise.all([
    admin
      .from("email_events")
      .select("id, recipient_email, template_name, status, created_at")
      .order("created_at", { ascending: false })
      .limit(15),
    getCompanySettings(),
  ]);
  const activeProvider = getActiveEmailProvider();

  const resendConfigured = Boolean(
    process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes("your_resend_api_key")
  );
  const brevoConfigured = Boolean(
    process.env.BREVO_SMTP_KEY && process.env.BREVO_SMTP_USER
  );
  const googleAuthConfigured = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#171717]">System Settings</h1>
        <p className="mt-1 text-sm text-[#666666]">
          Integration health, brand configuration summary, and transactional email delivery log.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Active Brand Configuration</p>
          <p className="mt-1 font-display text-lg font-bold text-[#171717]">{brandConfig.name}</p>
          <p className="mt-0.5 text-xs text-[#666666]">{brandConfig.tagline}</p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Email Automation (Resend)</p>
          <div className="mt-2">
            <Badge variant={resendConfigured ? "green" : "yellow"}>
              {resendConfigured ? "Configured" : "Not Configured (Safe Skip)"}
            </Badge>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Brevo SMTP Relay</p>
          <div className="mt-2">
            <Badge variant={brevoConfigured ? "green" : "yellow"}>
              {brevoConfigured ? "Configured" : "SMTP User/Key Incomplete"}
            </Badge>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <p className="text-xs text-[#666666]">Google OAuth</p>
          <div className="mt-2">
            <Badge variant={googleAuthConfigured ? "green" : "neutral"}>
              {googleAuthConfigured ? "Enabled" : "Disabled"}
            </Badge>
          </div>
        </div>
      </div>

      <AdminDocumentsSettingsClient initial={docSettings} activeProvider={activeProvider} />

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#171717]">Recent Email Delivery Events</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FA] uppercase text-[#666666]">
              <tr>
                <th className="px-3 py-2.5">Recipient</th>
                <th className="px-3 py-2.5">Template</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {(emailEvents ?? []).length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-4 text-[#666666]">
                    No email events logged yet.
                  </td>
                </tr>
              ) : (
                (emailEvents ?? []).map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-3 py-2.5 font-medium text-[#171717]">{ev.recipient_email}</td>
                    <td className="px-3 py-2.5 font-mono">{ev.template_name}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant={ev.status === "sent" ? "green" : "neutral"}>{ev.status}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
