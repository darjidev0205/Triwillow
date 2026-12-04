import { requirePermission } from "@/lib/auth/session";
import { AdminCompletionSettingsClient } from "@/components/admin/admin-completion-settings-client";

export default async function AdminCompletionSettingsPage() {
  await requirePermission("settings.manage");
  return <AdminCompletionSettingsClient />;
}
