import { requirePermission } from "@/lib/auth/session";
import { AdminRecruitmentDashboardClient } from "@/components/admin/admin-recruitment-dashboard-client";

export default async function AdminRecruitmentPage() {
  await requirePermission("enquiries.manage");
  return <AdminRecruitmentDashboardClient />;
}
