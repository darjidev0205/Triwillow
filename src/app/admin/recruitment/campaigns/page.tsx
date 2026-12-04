import { requirePermission } from "@/lib/auth/session";
import { AdminRecruitmentCampaignsClient } from "@/components/admin/admin-recruitment-campaigns-client";

export default async function AdminRecruitmentCampaignsPage() {
  await requirePermission("enquiries.manage");
  return <AdminRecruitmentCampaignsClient />;
}
