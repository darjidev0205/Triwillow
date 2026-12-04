import { requirePermission } from "@/lib/auth/session";
import { AdminRecruitmentApplicationsClient } from "@/components/admin/admin-recruitment-applications-client";

export default async function AdminRecruitmentApplicationsPage() {
  await requirePermission("enquiries.manage");
  return <AdminRecruitmentApplicationsClient />;
}
