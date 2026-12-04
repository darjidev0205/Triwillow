import { requirePermission } from "@/lib/auth/session";
import { AdminAssessmentBuilderClient } from "@/components/admin/admin-assessment-builder-client";

export default async function AdminAssessmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("projects.manage");
  const { id } = await params;
  return <AdminAssessmentBuilderClient assessmentId={id} />;
}
