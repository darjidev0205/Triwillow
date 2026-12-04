import { requirePermission } from "@/lib/auth/session";
import { AdminCompletionDetailClient } from "@/components/admin/admin-completion-detail-client";

export default async function AdminCompletionDetailPage({
  params,
}: {
  params: Promise<{ enrollmentId: string }>;
}) {
  await requirePermission("enrollments.view");
  const { enrollmentId } = await params;
  return <AdminCompletionDetailClient enrollmentId={enrollmentId} />;
}
