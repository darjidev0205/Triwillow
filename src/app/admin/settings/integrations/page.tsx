import { requirePermission } from "@/lib/auth/session";
import { AdminIntegrationsSettingsClient } from "@/components/admin/admin-integrations-settings-client";

export default async function AdminIntegrationsSettingsPage() {
  await requirePermission("settings.manage");
  return <AdminIntegrationsSettingsClient />;
}
