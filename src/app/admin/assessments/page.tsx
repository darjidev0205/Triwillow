import { requirePermission } from "@/lib/auth/session";
import { AdminAssessmentsClient } from "@/components/admin/admin-assessments-client";

export default async function AdminAssessmentsPage() {
  await requirePermission("projects.manage");
  return <AdminAssessmentsClient />;
}
