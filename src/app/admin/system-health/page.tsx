import { requirePermission } from "@/lib/auth/session";
import { AdminSystemHealthClient } from "@/components/admin/admin-system-health-client";

export default async function AdminSystemHealthPage() {
  await requirePermission("settings.manage");
  return <AdminSystemHealthClient />;
}
