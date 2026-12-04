import { NextResponse } from "next/server";
import { assertActiveInternApi } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getCompanySettings } from "@/services/offer-letter-service";
import { formatOfferLetterDate } from "@/lib/pdf/offer-letter-pdf";
import { generateCompletionSummaryPdf } from "@/lib/pdf/completion-summary-pdf";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";

export const runtime = "nodejs";

export async function GET() {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const { data: enrollment } = await admin
    .from("enrollments")
    .select(
      "id, student_id, official_start_date, scheduled_end_date, actual_completion_date, completion_status, domain:domains(name), program:programs(title)"
    )
    .eq("student_id", auth.ctx.userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!enrollment) {
    return NextResponse.json({ error: "Enrollment not found." }, { status: 404 });
  }

  const [report, settings, { data: authIntern }, { data: approvedSubs }, { data: bestResult }] =
    await Promise.all([
      evaluateProgramCompletionEligibility(enrollment.id),
      getCompanySettings(),
      admin
        .from("authorized_interns")
        .select("intern_id, full_name, email")
        .eq("user_id", auth.ctx.userId)
        .maybeSingle(),
      admin
        .from("submissions")
        .select("id, project:projects(title), submission_reviews(total_score, decision, reviewed_at)")
        .eq("enrollment_id", enrollment.id)
        .eq("status", "approved"),
      admin
        .from("assessment_results")
        .select("percentage, passed, assessment:assessments(title), attempt:assessment_attempts(attempt_number)")
        .eq("enrollment_id", enrollment.id)
        .order("percentage", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

  const domainObj = (Array.isArray(enrollment.domain) ? enrollment.domain[0] : enrollment.domain) as {
    name?: string;
  } | null;
  const progObj = (Array.isArray(enrollment.program) ? enrollment.program[0] : enrollment.program) as {
    title?: string;
  } | null;

  const approvedProjects = (approvedSubs ?? []).map((s) => {
    const p = (Array.isArray(s.project) ? s.project[0] : s.project) as { title?: string } | null;
    const revs = Array.isArray(s.submission_reviews) ? s.submission_reviews : [];
    const rev = revs.find((r) => r.decision === "approved");
    return {
      title: p?.title ?? "Approved Project",
      score: typeof rev?.total_score === "number" ? rev.total_score : null,
      approvedDate: rev?.reviewed_at ? formatOfferLetterDate(rev.reviewed_at) : "Verified",
    };
  });

  const assessmentObj = bestResult
    ? ((Array.isArray(bestResult.assessment)
        ? bestResult.assessment[0]
        : bestResult.assessment) as { title?: string } | null)
    : null;
  const attemptObj = bestResult
    ? ((Array.isArray(bestResult.attempt)
        ? bestResult.attempt[0]
        : bestResult.attempt) as { attempt_number?: number } | null)
    : null;

  const pdfBytes = await generateCompletionSummaryPdf({
    companyName: settings.company_name,
    tagline: settings.tagline,
    website: settings.website,
    internName: authIntern?.full_name ?? auth.ctx.profile.full_name,
    internId: authIntern?.intern_id ?? "N/A",
    internEmail: authIntern?.email ?? auth.ctx.email,
    domainName: domainObj?.name ?? "Assigned Domain",
    programTitle: progObj?.title ?? "Internship Program",
    startDateFormatted: formatOfferLetterDate(enrollment.official_start_date),
    endDateFormatted: formatOfferLetterDate(enrollment.scheduled_end_date),
    actualCompletionDateFormatted: enrollment.actual_completion_date
      ? formatOfferLetterDate(enrollment.actual_completion_date)
      : "In Progress",
    reportGeneratedDateFormatted: formatOfferLetterDate(new Date()),
    completionStatus: report?.completionStatus ?? enrollment.completion_status,
    verifiedProgressPct: report?.verifiedProgressPct ?? 0,
    approvedProjects,
    assessmentSummary: bestResult
      ? {
          title: assessmentObj?.title ?? "Final Assessment",
          percentage: Number(bestResult.percentage),
          passed: Boolean(bestResult.passed),
          attemptNumber: attemptObj?.attempt_number ?? 1,
        }
      : null,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Triwiilow-Completion-Report-${authIntern?.intern_id ?? "Intern"}.pdf"`,
    },
  });
}
