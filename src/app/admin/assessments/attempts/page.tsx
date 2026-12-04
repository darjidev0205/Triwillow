import { requirePermission } from "@/lib/auth/session";
import { AdminAssessmentAttemptsClient } from "@/components/admin/admin-assessment-attempts-client";

export default async function AdminAssessmentAttemptsPage() {
  await requirePermission("reviews.view");
  return <AdminAssessmentAttemptsClient />;
}
