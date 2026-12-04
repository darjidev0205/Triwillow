import { redirect } from "next/navigation";
import { requireActiveInternContext } from "@/lib/auth/session";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { InternAssessmentAttemptClient } from "@/components/intern/intern-assessment-attempt-client";

export default async function InternAssessmentAttemptPage({
  params,
  searchParams,
}: {
  params: Promise<{ assessmentId: string }>;
  searchParams: Promise<{ attemptId?: string }>;
}) {
  await requireActiveInternContext();
  const { assessmentId } = await params;
  const { attemptId } = await searchParams;

  if (!attemptId) {
    redirect(`/intern/assessment/${assessmentId}`);
  }

  return (
    <InternPortalShell>
      <InternAssessmentAttemptClient assessmentId={assessmentId} attemptId={attemptId} />
    </InternPortalShell>
  );
}
