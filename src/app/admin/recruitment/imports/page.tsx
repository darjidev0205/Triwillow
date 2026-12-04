import { requirePermission } from "@/lib/auth/session";
import { AdminRecruitmentImportsClient } from "@/components/admin/admin-recruitment-imports-client";

export default async function AdminRecruitmentImportsPage() {
  await requirePermission("enquiries.manage");
  return <AdminRecruitmentImportsClient />;
}
