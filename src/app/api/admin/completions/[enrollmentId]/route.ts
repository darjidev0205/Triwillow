import { NextResponse } from "next/server";
import {
  assertApiPermission,
  createNotification,
  hasPermission,
  writeAuditLog,
} from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  evaluateProgramCompletionEligibility,
  finalizeProgramCompletion,
} from "@/services/phase4-completion-service";
import { getCompanySettings } from "@/services/offer-letter-service";
import { formatOfferLetterDate } from "@/lib/pdf/offer-letter-pdf";
import { generateCompletionSummaryPdf } from "@/lib/pdf/completion-summary-pdf";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ enrollmentId: string }> }
) {
  const auth = await assertApiPermission("enrollments.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { enrollmentId } = await context.params;
  const url = new URL(request.url);
  const format = url.searchParams.get("format") || "json";

  const admin = createAdminSupabaseClient();
  const { data: enrollment } = await admin
    .from("enrollments")
    .select(
      "*, domain:domains(id, name, slug, accent_color), program:programs(title)"
    )
    .eq("id", enrollmentId)
    .maybeSingle();

  if (!enrollment) {
    return NextResponse.json({ error: "Enrollment not found." }, { status: 404 });
  }

  const [
    report,
    { data: authIntern },
    { data: projects },
    { data: submissions },
    { data: attempts },
    { data: results },
    { data: approvals },
    { data: history },
    { data: extensions },
    { data: completion },
  ] = await Promise.all([
    evaluateProgramCompletionEligibility(enrollmentId),
    admin
      .from("authorized_interns")
      .select("id, intern_id, full_name, email, batch_name, authorization_status")
      .eq("user_id", enrollment.student_id)
      .maybeSingle(),
    admin
      .from("enrollment_projects")
      .select("id, status, selected_at, project:projects(id, title, difficulty)")
      .eq("enrollment_id", enrollmentId),
    admin
      .from("submissions")
      .select("id, project_id, version_number, status, submitted_at, project:projects(title), submission_reviews(total_score, decision, feedback, reviewed_at)")
      .eq("enrollment_id", enrollmentId)
      .order("submitted_at", { ascending: false }),
    admin
      .from("assessment_attempts")
      .select("id, attempt_number, status, started_at, submitted_at, assessment:assessments(title)")
      .eq("enrollment_id", enrollmentId)
      .order("attempt_number", { ascending: false }),
    admin
      .from("assessment_results")
      .select("*, assessment:assessments(title)")
      .eq("enrollment_id", enrollmentId)
      .order("graded_at", { ascending: false }),
    admin
      .from("completion_approvals")
      .select("*, actor:profiles(full_name)")
      .eq("enrollment_id", enrollmentId)
      .order("created_at", { ascending: false }),
    admin
      .from("completion_status_history")
      .select("*")
      .eq("enrollment_id", enrollmentId)
      .order("created_at", { ascending: false }),
    admin
      .from("enrollment_extensions")
      .select("*")
      .eq("enrollment_id", enrollmentId)
      .order("created_at", { ascending: false }),
    admin
      .from("program_completions")
      .select("*")
      .eq("enrollment_id", enrollmentId)
      .maybeSingle(),
  ]);

  if (format === "pdf") {
    const settings = await getCompanySettings();
    const domainObj = (Array.isArray(enrollment.domain) ? enrollment.domain[0] : enrollment.domain) as {
      name?: string;
    } | null;
    const progObj = (Array.isArray(enrollment.program) ? enrollment.program[0] : enrollment.program) as {
      title?: string;
    } | null;

    const approvedProjects = (submissions ?? [])
      .filter((s) => s.status === "approved")
      .map((s) => {
        const p = (Array.isArray(s.project) ? s.project[0] : s.project) as { title?: string } | null;
        const revs = Array.isArray(s.submission_reviews) ? s.submission_reviews : [];
        const rev = revs.find((r) => r.decision === "approved");
        return {
          title: p?.title ?? "Approved Project",
          score: typeof rev?.total_score === "number" ? rev.total_score : null,
          approvedDate: rev?.reviewed_at ? formatOfferLetterDate(rev.reviewed_at) : "Verified",
        };
      });

    const bestResult = results?.[0] ?? null;
    const pdfBytes = await generateCompletionSummaryPdf({
      companyName: settings.company_name,
      tagline: settings.tagline,
      website: settings.website,
      internName: authIntern?.full_name ?? "Intern",
      internId: authIntern?.intern_id ?? "N/A",
      internEmail: authIntern?.email ?? "",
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
            title:
              ((Array.isArray(bestResult.assessment)
                ? bestResult.assessment[0]
                : bestResult.assessment) as { title?: string } | null)?.title ??
              "Final Assessment",
            percentage: Number(bestResult.percentage),
            passed: Boolean(bestResult.passed),
            attemptNumber: 1,
          }
        : null,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="Completion-Report-${authIntern?.intern_id ?? enrollmentId}.pdf"`,
      },
    });
  }

  return NextResponse.json({
    enrollment,
    authIntern,
    report,
    projects: projects ?? [],
    submissions: submissions ?? [],
    attempts: attempts ?? [],
    results: results ?? [],
    approvals: approvals ?? [],
    history: history ?? [],
    extensions: extensions ?? [],
    completion,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ enrollmentId: string }> }
) {
  const auth = await assertApiPermission("enrollments.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { enrollmentId } = await context.params;
  const body = await request.json();
  const action = String(body.action ?? "");
  const notes = String(body.notes ?? "");
  const reason = String(body.reason ?? "");

  const admin = createAdminSupabaseClient();
  const { data: enrollment } = await admin
    .from("enrollments")
    .select("*, domain:domains(name)")
    .eq("id", enrollmentId)
    .maybeSingle();

  if (!enrollment) {
    return NextResponse.json({ error: "Enrollment not found." }, { status: 404 });
  }

  const { data: authIntern } = await admin
    .from("authorized_interns")
    .select("id, intern_id, full_name, email")
    .eq("user_id", enrollment.student_id)
    .maybeSingle();

  const report = await evaluateProgramCompletionEligibility(enrollmentId, auth.ctx.userId);
  if (!report) {
    return NextResponse.json({ error: "Failed to evaluate enrollment." }, { status: 500 });
  }

  if (action === "re_evaluate") {
    return NextResponse.json({ report });
  }

  if (action === "approve" || action === "override_approved") {
    const isOverride = action === "override_approved";
    if (!report.eligibleForCompletion && !isOverride) {
      return NextResponse.json(
        {
          error:
            "Cannot approve completion while required criteria remain unmet. Use authorized override with reason if warranted.",
          ineligibilityReasons: report.ineligibilityReasons,
        },
        { status: 400 }
      );
    }

    if (isOverride) {
      if (!hasPermission(auth.ctx, "reviews.override") && !auth.ctx.isSuperAdmin) {
        return NextResponse.json(
          { error: "Missing permission (reviews.override) for exceptional override." },
          { status: 403 }
        );
      }
      if (!reason.trim()) {
        return NextResponse.json(
          { error: "Override reason is mandatory." },
          { status: 400 }
        );
      }
    }

    const domainObj = (Array.isArray(enrollment.domain) ? enrollment.domain[0] : enrollment.domain) as {
      name?: string;
    } | null;

    const completion = await finalizeProgramCompletion({
      enrollmentId,
      studentId: enrollment.student_id,
      authorizedInternId: enrollment.authorized_intern_id ?? authIntern?.id ?? null,
      domainId: enrollment.domain_id,
      mode: isOverride ? "admin_override" : "manual_approved",
      actorId: auth.ctx.userId,
      approvedCount: report.approvedProjectsCount,
      progressPct: report.verifiedProgressPct,
      averageProjectScore: report.averageProjectScore,
      assessmentPercentage: report.assessmentPercentage,
      credentialType: report.snapshot.credential_type,
      overrideReason: isOverride ? reason : null,
      internName: authIntern?.full_name ?? "Intern",
      internEmail: authIntern?.email ?? "",
      internCode: authIntern?.intern_id ?? "N/A",
      domainName: domainObj?.name ?? "Assigned Domain",
      startDate: enrollment.official_start_date,
      endDate: enrollment.scheduled_end_date,
    });

    await admin.from("completion_approvals").insert({
      enrollment_id: enrollmentId,
      completion_id: completion?.id ?? null,
      actor_id: auth.ctx.userId,
      decision: isOverride ? "override_approved" : "approved",
      notes,
      override_reason: isOverride ? reason : null,
    });

    const refreshed = await evaluateProgramCompletionEligibility(enrollmentId, auth.ctx.userId);
    return NextResponse.json({ completion, report: refreshed });
  }

  if (action === "on_hold" || action === "clarification_requested") {
    const newStatus = action === "on_hold" ? "completion_under_review" : "in_progress";
    await Promise.all([
      admin
        .from("enrollments")
        .update({
          completion_status: newStatus,
          admin_restriction: action === "on_hold",
          restriction_reason: action === "on_hold" ? reason || notes || "Completion placed on hold" : null,
        })
        .eq("id", enrollmentId),
      admin.from("completion_approvals").insert({
        enrollment_id: enrollmentId,
        actor_id: auth.ctx.userId,
        decision: action,
        notes: notes || reason,
      }),
      admin.from("completion_status_history").insert({
        enrollment_id: enrollmentId,
        previous_status: enrollment.completion_status,
        new_status: newStatus,
        changed_by: auth.ctx.userId,
        reason: reason || notes || action,
      }),
      createNotification({
        userId: enrollment.student_id,
        eventType: "completion_review_update",
        title:
          action === "on_hold"
            ? "Program Completion Placed On Hold"
            : "Clarification Requested on Program Completion",
        message: reason || notes || "Please check your completion dashboard.",
        linkUrl: "/intern/completion",
      }),
      writeAuditLog({
        actorId: auth.ctx.userId,
        action: `completion.${action}`,
        entityType: "enrollment",
        entityId: enrollmentId,
        reason: reason || notes,
      }),
    ]);

    return NextResponse.json({ ok: true });
  }

  if (action === "revoke") {
    if (!reason.trim()) {
      return NextResponse.json({ error: "Revocation reason is required." }, { status: 400 });
    }
    await Promise.all([
      admin
        .from("program_completions")
        .update({
          completion_status: "completion_revoked",
          revoked_at: new Date().toISOString(),
          revocation_reason: reason,
        })
        .eq("enrollment_id", enrollmentId),
      admin
        .from("enrollments")
        .update({
          completion_status: "completion_revoked",
          certificate_eligible: false,
        })
        .eq("id", enrollmentId),
      admin.from("completion_approvals").insert({
        enrollment_id: enrollmentId,
        actor_id: auth.ctx.userId,
        decision: "revoked",
        notes: reason,
      }),
      writeAuditLog({
        actorId: auth.ctx.userId,
        action: "completion.revoked",
        entityType: "enrollment",
        entityId: enrollmentId,
        reason,
      }),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (action === "extend_deadline") {
    const addedDays = Math.max(1, Number(body.added_days || 7));
    if (!reason.trim()) {
      return NextResponse.json({ error: "Extension reason is required." }, { status: 400 });
    }
    const prevEnd = new Date(enrollment.scheduled_end_date);
    const newEnd = new Date(prevEnd.getTime() + addedDays * 86400000);
    const newEndIso = newEnd.toISOString();

    await Promise.all([
      admin.from("enrollment_extensions").insert({
        enrollment_id: enrollmentId,
        action_type: body.action_type === "grace_period" ? "grace_period" : "extension",
        previous_end_date: enrollment.scheduled_end_date,
        new_end_date: newEndIso,
        added_days: addedDays,
        reason,
        approved_by: auth.ctx.userId,
      }),
      admin
        .from("enrollments")
        .update({
          scheduled_end_date: newEndIso,
          grace_period_until:
            body.action_type === "grace_period" ? newEndIso : enrollment.grace_period_until,
          status: enrollment.status === "expired" ? "active" : enrollment.status,
        })
        .eq("id", enrollmentId),
      createNotification({
        userId: enrollment.student_id,
        eventType: "enrollment_extended",
        title: `Program Deadline Extended (+${addedDays} days)`,
        message: `Your scheduled end date has been extended to ${newEndIso.slice(0, 10)}. Reason: ${reason}`,
        linkUrl: "/intern/completion",
      }),
      writeAuditLog({
        actorId: auth.ctx.userId,
        action: "enrollment.extended",
        entityType: "enrollment",
        entityId: enrollmentId,
        updatedValues: { added_days: addedDays, new_end_date: newEndIso },
        reason,
      }),
    ]);

    const refreshed = await evaluateProgramCompletionEligibility(enrollmentId, auth.ctx.userId);
    return NextResponse.json({ ok: true, report: refreshed });
  }

  return NextResponse.json({ error: "Unsupported completion action." }, { status: 400 });
}
