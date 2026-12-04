import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createNotification, writeAuditLog } from "@/lib/auth/session";
import { getInternPortalBaseUrl } from "@/lib/app-url";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";

export type CompletionLifecycleStatus =
  | "in_progress"
  | "project_requirements_completed"
  | "assessment_pending"
  | "assessment_failed"
  | "awaiting_final_approval"
  | "eligible_for_completion"
  | "completed"
  | "certificate_eligible"
  | "certificate_issued"
  | "completion_under_review"
  | "completion_revoked";

export interface EnrollmentRuleSnapshot {
  id: string;
  enrollment_id: string;
  source_rule_id: string | null;
  total_available_projects: number;
  required_approved_projects: number;
  mandatory_project_ids: string[];
  min_project_passing_score: number;
  min_overall_evaluation_score: number;
  min_duration_days: number;
  final_assessment_required: boolean;
  final_assessment_passing_score: number;
  max_assessment_attempts: number;
  retake_cooldown_hours: number;
  allow_early_assessment: boolean;
  final_admin_approval_required: boolean;
  auto_completion_enabled: boolean;
  grace_period_days: number;
  credential_type: "supervised_internship" | "project_training";
}

export interface EligibilityCheckResult {
  key: string;
  label: string;
  met: boolean;
  applicable: boolean;
  detail: string;
}

export interface CompletionEvaluationReport {
  enrollmentId: string;
  studentId: string;
  approvedProjectsCount: number;
  requiredProjectsCount: number;
  verifiedProgressPct: number;
  averageProjectScore: number | null;
  assessmentPassed: boolean;
  assessmentPercentage: number | null;
  assessmentStatus: "not_required" | "locked" | "pending" | "passed" | "failed" | "pending_review";
  completionStatus: CompletionLifecycleStatus;
  eligibleForCompletion: boolean;
  certificateEligible: boolean;
  checks: EligibilityCheckResult[];
  remainingRequirements: string[];
  ineligibilityReasons: string[];
  nextStepMessage: string;
  evaluatedAt: string;
  snapshot: EnrollmentRuleSnapshot;
}

export async function getOrSnapshotEnrollmentRequirements(
  enrollmentId: string
): Promise<EnrollmentRuleSnapshot | null> {
  const admin = createAdminSupabaseClient();

  const { data: existing } = await admin
    .from("enrollment_completion_requirements")
    .select("*")
    .eq("enrollment_id", enrollmentId)
    .maybeSingle();

  if (existing) {
    return {
      ...existing,
      mandatory_project_ids: Array.isArray(existing.mandatory_project_ids)
        ? (existing.mandatory_project_ids as string[])
        : [],
    } as EnrollmentRuleSnapshot;
  }

  const { data: enrollment } = await admin
    .from("enrollments")
    .select(
      "id, domain_id, program_id, required_projects_count, program:programs(min_duration_days, passing_score, require_final_evaluation, credential_type, auto_issue_certificates)"
    )
    .eq("id", enrollmentId)
    .maybeSingle();

  if (!enrollment) return null;

  const { data: rules } = await admin
    .from("program_completion_rules")
    .select("*")
    .eq("domain_id", enrollment.domain_id)
    .eq("is_active", true);

  const programRule =
    rules?.find((r) => r.program_id === enrollment.program_id) ??
    rules?.find((r) => r.program_id === null) ??
    null;

  const prog = (Array.isArray(enrollment.program) ? enrollment.program[0] : enrollment.program) as {
    min_duration_days?: number;
    passing_score?: number;
    require_final_evaluation?: boolean;
    credential_type?: string;
  } | null;

  const insertPayload = {
    enrollment_id: enrollmentId,
    source_rule_id: programRule?.id ?? null,
    total_available_projects: programRule?.total_available_projects ?? 12,
    required_approved_projects:
      programRule?.required_approved_projects ?? enrollment.required_projects_count ?? 4,
    mandatory_project_ids: programRule?.mandatory_project_ids ?? [],
    min_project_passing_score: programRule?.min_project_passing_score ?? prog?.passing_score ?? 70,
    min_overall_evaluation_score: programRule?.min_overall_evaluation_score ?? 70,
    min_duration_days: programRule?.min_duration_days ?? prog?.min_duration_days ?? 14,
    final_assessment_required:
      programRule?.final_assessment_required ?? Boolean(prog?.require_final_evaluation),
    final_assessment_passing_score: programRule?.final_assessment_passing_score ?? 70,
    max_assessment_attempts: programRule?.max_assessment_attempts ?? 3,
    retake_cooldown_hours: programRule?.retake_cooldown_hours ?? 12,
    allow_early_assessment: programRule?.allow_early_assessment ?? false,
    final_admin_approval_required: programRule?.final_admin_approval_required ?? true,
    auto_completion_enabled: programRule?.auto_completion_enabled ?? false,
    grace_period_days: programRule?.grace_period_days ?? 7,
    credential_type:
      (programRule?.credential_type as "supervised_internship" | "project_training") ??
      ((prog?.credential_type as "supervised_internship" | "project_training") ||
        "supervised_internship"),
  };

  const { data: created } = await admin
    .from("enrollment_completion_requirements")
    .upsert(insertPayload, { onConflict: "enrollment_id" })
    .select("*")
    .single();

  if (!created) return null;

  return {
    ...created,
    mandatory_project_ids: Array.isArray(created.mandatory_project_ids)
      ? (created.mandatory_project_ids as string[])
      : [],
  } as EnrollmentRuleSnapshot;
}

export async function evaluateProgramCompletionEligibility(
  enrollmentId: string,
  actorId?: string | null
): Promise<CompletionEvaluationReport | null> {
  const admin = createAdminSupabaseClient();

  const snapshot = await getOrSnapshotEnrollmentRequirements(enrollmentId);
  if (!snapshot) return null;

  const { data: enrollment } = await admin
    .from("enrollments")
    .select(
      "id, student_id, authorized_intern_id, domain_id, status, completion_status, official_start_date, scheduled_end_date, grace_period_until, admin_restriction, restriction_reason, actual_completion_date, domain:domains(name)"
    )
    .eq("id", enrollmentId)
    .maybeSingle();

  if (!enrollment) return null;

  const [
    { data: authIntern },
    { data: internProf },
    { data: approvedEps },
    { data: approvedSubs },
    { data: assessmentResults },
    { data: existingCompletion },
  ] = await Promise.all([
    admin
      .from("authorized_interns")
      .select("id, intern_id, full_name, email, authorization_status, activated_at")
      .eq("user_id", enrollment.student_id)
      .maybeSingle(),
    admin
      .from("intern_profiles")
      .select("status, must_change_password")
      .eq("user_id", enrollment.student_id)
      .maybeSingle(),
    admin
      .from("enrollment_projects")
      .select("project_id")
      .eq("enrollment_id", enrollmentId)
      .eq("status", "approved"),
    admin
      .from("submissions")
      .select("id, project_id, submission_reviews(total_score, decision)")
      .eq("enrollment_id", enrollmentId)
      .eq("status", "approved"),
    admin
      .from("assessment_results")
      .select("id, percentage, passed, grading_status, graded_at")
      .eq("enrollment_id", enrollmentId)
      .order("graded_at", { ascending: false }),
    admin
      .from("program_completions")
      .select("*")
      .eq("enrollment_id", enrollmentId)
      .maybeSingle(),
  ]);

  // 1. Account authorization & 2. Activation
  const authValid =
    !authIntern ||
    !["draft", "pending_payment", "suspended", "revoked", "archived"].includes(
      authIntern.authorization_status
    );
  const internStatusValid =
    !internProf ||
    !["suspended", "revoked", "terminated", "archived"].includes(internProf.status);
  const accountAuthorized = authValid && internStatusValid;
  const accountActivated = Boolean(authIntern?.activated_at ?? !internProf?.must_change_password);

  // 3. Enrollment validity (active, completed, or within grace period)
  const now = Date.now();
  const inGrace =
    enrollment.status === "expired" &&
    Boolean(enrollment.grace_period_until) &&
    new Date(enrollment.grace_period_until as string).getTime() >= now;
  const enrollmentValid =
    enrollment.status === "active" || enrollment.status === "completed" || inGrace;

  // 4. Verified distinct approved projects
  const distinctApproved = new Set((approvedEps ?? []).map((r) => r.project_id));
  const approvedCount = distinctApproved.size;
  const requiredCount = Math.max(1, snapshot.required_approved_projects);
  const progressPct = Math.min(100, Math.round((approvedCount / requiredCount) * 100));
  const requiredProjectsMet = approvedCount >= requiredCount;

  // 5. Mandatory projects
  const mandatoryIds = snapshot.mandatory_project_ids ?? [];
  const mandatoryProjectsMet =
    mandatoryIds.length === 0 || mandatoryIds.every((pid) => distinctApproved.has(pid));

  // 6. Average project evaluation score across distinct approved projects
  const projectScoreMap = new Map<string, number>();
  for (const sub of approvedSubs ?? []) {
    const reviews = Array.isArray(sub.submission_reviews) ? sub.submission_reviews : [];
    const latestApprovedReview = reviews.find((r) => r.decision === "approved");
    if (latestApprovedReview && typeof latestApprovedReview.total_score === "number") {
      const prev = projectScoreMap.get(sub.project_id) ?? 0;
      projectScoreMap.set(sub.project_id, Math.max(prev, latestApprovedReview.total_score));
    }
  }
  const scoredValues = Array.from(projectScoreMap.values());
  const averageProjectScore =
    scoredValues.length > 0
      ? Number((scoredValues.reduce((a, b) => a + b, 0) / scoredValues.length).toFixed(2))
      : null;

  const avgScoreMet =
    snapshot.min_overall_evaluation_score <= 0 ||
    (requiredProjectsMet &&
      (averageProjectScore === null ||
        averageProjectScore >= snapshot.min_overall_evaluation_score));

  // 7. Minimum duration
  const elapsedDays = Math.max(
    0,
    Math.floor((now - new Date(enrollment.official_start_date).getTime()) / 86400000)
  );
  const minDurationMet = elapsedDays >= snapshot.min_duration_days;

  // 8. Final assessment
  const passedResult = (assessmentResults ?? []).find((r) => r.passed && r.grading_status === "graded");
  const pendingReviewResult = (assessmentResults ?? []).find(
    (r) => r.grading_status === "pending_manual_review"
  );
  const latestResult = assessmentResults?.[0] ?? null;

  let assessmentStatus: CompletionEvaluationReport["assessmentStatus"] = "not_required";
  let assessmentMet = true;
  if (snapshot.final_assessment_required) {
    if (passedResult) {
      assessmentStatus = "passed";
      assessmentMet = true;
    } else if (pendingReviewResult) {
      assessmentStatus = "pending_review";
      assessmentMet = false;
    } else if (!requiredProjectsMet && !snapshot.allow_early_assessment) {
      assessmentStatus = "locked";
      assessmentMet = false;
    } else if (latestResult && !latestResult.passed) {
      assessmentStatus = "failed";
      assessmentMet = false;
    } else {
      assessmentStatus = "pending";
      assessmentMet = false;
    }
  }

  const assessmentPercentage = passedResult
    ? Number(passedResult.percentage)
    : latestResult
    ? Number(latestResult.percentage)
    : null;

  // 9. Restriction check
  const noRestriction = !enrollment.admin_restriction;

  // 10. Final approval check
  const completionApproved =
    Boolean(existingCompletion) && existingCompletion?.completion_status !== "completion_revoked";
  const finalApprovalMet = !snapshot.final_admin_approval_required || completionApproved;

  const corePrerequisitesMet =
    accountAuthorized &&
    accountActivated &&
    enrollmentValid &&
    requiredProjectsMet &&
    mandatoryProjectsMet &&
    avgScoreMet &&
    minDurationMet &&
    assessmentMet &&
    noRestriction;

  let completionStatus: CompletionLifecycleStatus = "in_progress";
  if (existingCompletion?.completion_status === "completion_revoked") {
    completionStatus = "completion_revoked";
  } else if (existingCompletion?.completion_status === "completion_under_review") {
    completionStatus = "completion_under_review";
  } else if (completionApproved) {
    completionStatus = "certificate_eligible";
  } else if (corePrerequisitesMet && snapshot.final_admin_approval_required) {
    completionStatus = "awaiting_final_approval";
  } else if (corePrerequisitesMet && !snapshot.final_admin_approval_required) {
    completionStatus = "eligible_for_completion";
  } else if (assessmentStatus === "failed") {
    completionStatus = "assessment_failed";
  } else if (
    snapshot.final_assessment_required &&
    (requiredProjectsMet || snapshot.allow_early_assessment) &&
    !assessmentMet
  ) {
    completionStatus = "assessment_pending";
  } else if (requiredProjectsMet && mandatoryProjectsMet) {
    completionStatus = "project_requirements_completed";
  }

  const checks: EligibilityCheckResult[] = [
    {
      key: "account_authorized",
      label: "Account authorization is valid",
      met: accountAuthorized,
      applicable: true,
      detail: accountAuthorized ? "Authorized" : "Account suspended or revoked",
    },
    {
      key: "account_activated",
      label: "Account activation & password setup complete",
      met: accountActivated,
      applicable: true,
      detail: accountActivated ? "Activated" : "Activation pending",
    },
    {
      key: "enrollment_valid",
      label: "Active program enrollment",
      met: enrollmentValid,
      applicable: true,
      detail: inGrace ? "Active (grace period)" : `Status: ${enrollment.status}`,
    },
    {
      key: "required_projects",
      label: `Required approved projects (${approvedCount}/${requiredCount})`,
      met: requiredProjectsMet,
      applicable: true,
      detail: `${approvedCount} of ${requiredCount} distinct projects approved`,
    },
    {
      key: "mandatory_projects",
      label: "Mandatory projects approved",
      met: mandatoryProjectsMet,
      applicable: mandatoryIds.length > 0,
      detail:
        mandatoryIds.length > 0
          ? mandatoryProjectsMet
            ? "All mandatory projects approved"
            : "One or more mandatory projects pending"
          : "None configured",
    },
    {
      key: "avg_score",
      label: `Minimum overall evaluation score (${snapshot.min_overall_evaluation_score}%)`,
      met: avgScoreMet,
      applicable: snapshot.min_overall_evaluation_score > 0,
      detail:
        averageProjectScore !== null
          ? `Average score: ${averageProjectScore}%`
          : "Awaiting approved project scores",
    },
    {
      key: "min_duration",
      label: `Minimum program duration (${snapshot.min_duration_days} days)`,
      met: minDurationMet,
      applicable: snapshot.min_duration_days > 0,
      detail: `${elapsedDays} of ${snapshot.min_duration_days} days elapsed`,
    },
    {
      key: "final_assessment",
      label: `Final assessment (${snapshot.final_assessment_passing_score}% passing)`,
      met: assessmentMet,
      applicable: snapshot.final_assessment_required,
      detail: snapshot.final_assessment_required
        ? `Assessment status: ${assessmentStatus.replace(/_/g, " ")}`
        : "Not required for this program",
    },
    {
      key: "no_restriction",
      label: "No unresolved administrative restriction",
      met: noRestriction,
      applicable: true,
      detail: noRestriction
        ? "Clear"
        : enrollment.restriction_reason || "Administrative hold active",
    },
    {
      key: "final_approval",
      label: "Final administrator completion approval",
      met: finalApprovalMet,
      applicable: snapshot.final_admin_approval_required,
      detail: completionApproved
        ? "Approved"
        : snapshot.final_admin_approval_required
        ? "Awaiting administrator approval"
        : "Automatic completion enabled",
    },
  ];

  const remainingRequirements = checks
    .filter((c) => c.applicable && !c.met)
    .map((c) => c.label);

  const ineligibilityReasons = checks
    .filter((c) => c.applicable && !c.met)
    .map((c) => `${c.label}: ${c.detail}`);

  let nextStepMessage = "All requirements are complete.";
  if (completionStatus === "completion_revoked") {
    nextStepMessage = "Completion status was revoked by an administrator.";
  } else if (completionApproved) {
    nextStepMessage =
      "Program completion verified. You are eligible for your completion certificate.";
  } else if (!requiredProjectsMet) {
    const rem = requiredCount - approvedCount;
    nextStepMessage = `Complete ${rem} more approved project${rem === 1 ? "" : "s"}.`;
  } else if (snapshot.final_assessment_required && !assessmentMet) {
    nextStepMessage =
      assessmentStatus === "pending_review"
        ? "Your final assessment is awaiting reviewer grading."
        : assessmentStatus === "failed"
        ? "Review feedback and complete an authorized assessment retake."
        : "Your final assessment is now available.";
  } else if (!minDurationMet) {
    nextStepMessage = `${snapshot.min_duration_days - elapsedDays} day(s) remaining for minimum duration.`;
  } else if (snapshot.final_admin_approval_required) {
    nextStepMessage = "All requirements are complete. Awaiting administrator approval.";
  }

  const evaluatedAt = new Date().toISOString();

  // Persist evaluation & update certificate_eligibility + enrollment
  await Promise.all([
    admin.from("certificate_eligibility").upsert(
      {
        enrollment_id: enrollmentId,
        student_id: enrollment.student_id,
        authorized_intern_id: enrollment.authorized_intern_id ?? null,
        required_projects_met: requiredProjectsMet,
        mandatory_projects_met: mandatoryProjectsMet,
        min_duration_met: minDurationMet,
        final_evaluation_met: assessmentMet,
        assessment_met: assessmentMet,
        avg_score_met: avgScoreMet,
        final_approval_met: finalApprovalMet,
        account_active: accountAuthorized && enrollmentValid,
        no_admin_restriction: noRestriction,
        eligible_for_completion: corePrerequisitesMet && finalApprovalMet,
        completion_status: completionStatus,
        remaining_requirements: remainingRequirements,
        ineligibility_reasons: ineligibilityReasons,
        status_message: nextStepMessage,
        evaluated_at: evaluatedAt,
      },
      { onConflict: "enrollment_id" }
    ),
    admin
      .from("enrollments")
      .update({
        approved_projects_count: approvedCount,
        progress_percentage: progressPct,
        completion_status: completionStatus,
        certificate_eligible: completionApproved,
        final_evaluation_completed: assessmentMet,
        last_evaluated_at: evaluatedAt,
      })
      .eq("id", enrollmentId),
    admin.from("completion_evaluations").insert({
      enrollment_id: enrollmentId,
      student_id: enrollment.student_id,
      completion_status: completionStatus,
      verified_progress_pct: progressPct,
      approved_projects_count: approvedCount,
      required_projects_count: requiredCount,
      average_project_score: averageProjectScore,
      assessment_percentage: assessmentPercentage,
      checks,
      remaining_requirements: remainingRequirements,
      ineligibility_reasons: ineligibilityReasons,
      eligible_for_completion: corePrerequisitesMet,
      evaluated_by: actorId ?? null,
      evaluated_at: evaluatedAt,
    }),
  ]);

  if (enrollment.completion_status !== completionStatus) {
    await admin.from("completion_status_history").insert({
      enrollment_id: enrollmentId,
      previous_status: enrollment.completion_status,
      new_status: completionStatus,
      changed_by: actorId ?? null,
      reason: nextStepMessage,
    });
  }

  // Trigger Automatic Completion when enabled & manual approval is NOT required
  if (
    corePrerequisitesMet &&
    snapshot.auto_completion_enabled &&
    !snapshot.final_admin_approval_required &&
    !existingCompletion
  ) {
    await finalizeProgramCompletion({
      enrollmentId,
      studentId: enrollment.student_id,
      authorizedInternId: enrollment.authorized_intern_id ?? null,
      domainId: enrollment.domain_id,
      mode: "automatic",
      actorId: actorId ?? null,
      approvedCount,
      progressPct,
      averageProjectScore,
      assessmentPercentage,
      credentialType: snapshot.credential_type,
      internName: authIntern?.full_name ?? "Intern",
      internEmail: authIntern?.email ?? "",
      internCode: authIntern?.intern_id ?? "N/A",
      domainName:
        ((Array.isArray(enrollment.domain) ? enrollment.domain[0] : enrollment.domain) as {
          name?: string;
        } | null)?.name ?? "Assigned Domain",
      startDate: enrollment.official_start_date,
      endDate: enrollment.scheduled_end_date,
    });
    completionStatus = "certificate_eligible";
  }

  return {
    enrollmentId,
    studentId: enrollment.student_id,
    approvedProjectsCount: approvedCount,
    requiredProjectsCount: requiredCount,
    verifiedProgressPct: progressPct,
    averageProjectScore,
    assessmentPassed: assessmentMet,
    assessmentPercentage,
    assessmentStatus,
    completionStatus,
    eligibleForCompletion: corePrerequisitesMet,
    certificateEligible: completionApproved || completionStatus === "certificate_eligible",
    checks,
    remainingRequirements,
    ineligibilityReasons,
    nextStepMessage,
    evaluatedAt,
    snapshot,
  };
}

export async function finalizeProgramCompletion(params: {
  enrollmentId: string;
  studentId: string;
  authorizedInternId: string | null;
  domainId: string;
  mode: "automatic" | "manual_approved" | "admin_override";
  actorId: string | null;
  approvedCount: number;
  progressPct: number;
  averageProjectScore: number | null;
  assessmentPercentage: number | null;
  credentialType: string;
  overrideReason?: string | null;
  internName: string;
  internEmail: string;
  internCode: string;
  domainName: string;
  startDate: string;
  endDate: string;
}) {
  const admin = createAdminSupabaseClient();
  const nowIso = new Date().toISOString();

  // Idempotent insert: one completion per enrollment
  const { data: existing } = await admin
    .from("program_completions")
    .select("*")
    .eq("enrollment_id", params.enrollmentId)
    .maybeSingle();

  let completion = existing;
  if (!completion) {
    const { data: inserted } = await admin
      .from("program_completions")
      .insert({
        enrollment_id: params.enrollmentId,
        student_id: params.studentId,
        authorized_intern_id: params.authorizedInternId,
        domain_id: params.domainId,
        completion_mode: params.mode,
        completion_status: "certificate_eligible",
        verified_progress_pct: params.progressPct,
        approved_projects_count: params.approvedCount,
        average_project_score: params.averageProjectScore,
        final_assessment_score: params.assessmentPercentage,
        credential_type: params.credentialType,
        actual_completion_date: nowIso,
        approved_at: nowIso,
        approved_by: params.actorId,
        override_reason: params.overrideReason ?? null,
      })
      .select("*")
      .single();
    completion = inserted;
  }

  await Promise.all([
    admin
      .from("enrollments")
      .update({
        status: "completed",
        completion_status: "certificate_eligible",
        actual_completion_date: completion?.actual_completion_date ?? nowIso,
        completion_approval_date: nowIso,
        certificate_eligible: true,
      })
      .eq("id", params.enrollmentId),
    admin
      .from("certificate_eligibility")
      .update({
        final_approval_met: true,
        eligible_for_completion: true,
        completion_status: "certificate_eligible",
        status_message: "Program completion verified. Eligible for completion certificate.",
        evaluated_at: nowIso,
      })
      .eq("enrollment_id", params.enrollmentId),
    admin.from("completion_status_history").insert({
      enrollment_id: params.enrollmentId,
      previous_status: params.mode === "automatic" ? "eligible_for_completion" : "awaiting_final_approval",
      new_status: "certificate_eligible",
      changed_by: params.actorId,
      reason: params.overrideReason || `Program completion recorded (${params.mode}).`,
    }),
    admin.from("intern_activity_logs").insert({
      user_id: params.studentId,
      authorized_intern_id: params.authorizedInternId,
      event_type: "program_completed",
      metadata: {
        enrollment_id: params.enrollmentId,
        mode: params.mode,
        approved_projects_count: params.approvedCount,
      },
    }),
    createNotification({
      userId: params.studentId,
      eventType: "program_completed",
      title: "Program Completion Verified & Certificate Unlocked!",
      message: "Congratulations! Your program completion has been verified and certificate eligibility is unlocked.",
      linkUrl: "/intern/certificates",
    }),
    writeAuditLog({
      actorId: params.actorId,
      action: "program.completed",
      entityType: "enrollment",
      entityId: params.enrollmentId,
      updatedValues: {
        mode: params.mode,
        completion_status: "certificate_eligible",
      },
      reason: params.overrideReason ?? null,
    }),
  ]);

  if (params.internEmail) {
    const appUrl = getInternPortalBaseUrl();
    try {
      await sendTransactionalEmail({
        to: params.internEmail,
        template: "program_completed",
        subject: "Congratulations! Your Triwiilow Program Is Completed",
        idempotencyKey: `completion-email:${params.enrollmentId}`,
        html: buildBrandedEmailHtml(
          "Program Completion Verified",
          `<p>Hi ${params.internName},</p>
           <p>Congratulations! Your Triwiilow program completion has been officially verified.</p>
           <p><strong>Intern ID:</strong> ${params.internCode}<br/>
           <strong>Domain:</strong> ${params.domainName}<br/>
           <strong>Program Dates:</strong> ${params.startDate.slice(0, 10)} to ${params.endDate.slice(0, 10)}<br/>
           <strong>Approved Projects:</strong> ${params.approvedCount}</p>
           <p><strong>Next Steps:</strong> Visit your portal to view your verified completion checklist and certificate eligibility status.</p>
           <p><a href="${appUrl}/intern/completion" style="color:#4285F4;font-weight:600;">Open Completion Dashboard →</a></p>
           <p style="margin-top:20px;">Best regards,<br/><strong>Dev</strong><br/>Head — Triwiilow</p>`
        ),
      });
    } catch {
      // Non-blocking email failure
    }
  }

  // Phase 5: Trigger automatic certificate issuance only if active published template is set to 'automatic'
  try {
    const { data: autoTpl } = await admin
      .from("certificate_templates")
      .select("id, issuance_mode")
      .eq("credential_type", params.credentialType)
      .eq("is_active", true)
      .eq("status", "published")
      .eq("issuance_mode", "automatic")
      .limit(1)
      .maybeSingle();

    if (autoTpl) {
      const { issueCertificateIdempotent } = await import("@/services/certificate-service");
      await issueCertificateIdempotent({
        enrollmentId: params.enrollmentId,
        actorId: params.actorId,
        mode: "automatic",
        reason: "Automatic certificate issuance after verified program completion",
      });
    }
  } catch {
    // Recoverable: certificate remains eligible for manual/retry issuance
  }

  return completion;
}
