import { requirePermission } from "@/lib/auth/session";
import { AdminCompletionsClient } from "@/components/admin/admin-completions-client";

export default async function AdminCompletionsPage() {
  await requirePermission("enrollments.view");
  return <AdminCompletionsClient />;
}
