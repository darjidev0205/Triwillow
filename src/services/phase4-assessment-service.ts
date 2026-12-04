import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createNotification, writeAuditLog } from "@/lib/auth/session";
import { evaluateProgramCompletionEligibility } from "@/services/phase4-completion-service";

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface AssessmentEligibilityResult {
  canStart: boolean;
  reason: string;
  attemptsUsed: number;
  maxAttempts: number;
  cooldownRemainingMinutes: number;
  activeAttemptId: string | null;
}

export async function checkInternAssessmentEligibility(
  userId: string,
  assessmentId: string
): Promise<{
  assessment: Record<string, unknown> | null;
  enrollment: Record<string, unknown> | null;
  eligibility: AssessmentEligibilityResult;
}> {
  const admin = createAdminSupabaseClient();

  const [{ data: assessment }, { data: enrollment }] = await Promise.all([
    admin.from("assessments").select("*, domain:domains(name, slug)").eq("id", assessmentId).maybeSingle(),
    admin
      .from("enrollments")
      .select("id, student_id, domain_id, status, approved_projects_count, required_projects_count, grace_period_until, admin_restriction")
      .eq("student_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!assessment || !enrollment) {
    return {
      assessment: assessment ?? null,
      enrollment: enrollment ?? null,
      eligibility: {
        canStart: false,
        reason: "Assessment or active enrollment not found.",
        attemptsUsed: 0,
        maxAttempts: 0,
        cooldownRemainingMinutes: 0,
        activeAttemptId: null,
      },
    };
  }

  if (assessment.status !== "published") {
    return {
      assessment,
      enrollment,
      eligibility: {
        canStart: false,
        reason: "This assessment is not currently published.",
        attemptsUsed: 0,
        maxAttempts: assessment.max_attempts,
        cooldownRemainingMinutes: 0,
        activeAttemptId: null,
      },
    };
  }

  if (assessment.domain_id !== enrollment.domain_id) {
    return {
      assessment,
      enrollment,
      eligibility: {
        canStart: false,
        reason: "This assessment is not assigned to your enrollment domain.",
        attemptsUsed: 0,
        maxAttempts: assessment.max_attempts,
        cooldownRemainingMinutes: 0,
        activeAttemptId: null,
      },
    };
  }

  if (enrollment.admin_restriction) {
    return {
      assessment,
      enrollment,
      eligibility: {
        canStart: false,
        reason: "Administrative restriction is active on your enrollment.",
        attemptsUsed: 0,
        maxAttempts: assessment.max_attempts,
        cooldownRemainingMinutes: 0,
        activeAttemptId: null,
      },
    };
  }

  const evalReport = await evaluateProgramCompletionEligibility(enrollment.id);
  const snapshot = evalReport?.snapshot;

  const projectsMet =
    (evalReport?.approvedProjectsCount ?? enrollment.approved_projects_count ?? 0) >=
    (snapshot?.required_approved_projects ?? enrollment.required_projects_count ?? 4);

  if (!projectsMet && !snapshot?.allow_early_assessment) {
    return {
      assessment,
      enrollment,
      eligibility: {
        canStart: false,
        reason: "Complete your required projects to unlock the final assessment.",
        attemptsUsed: 0,
        maxAttempts: snapshot?.max_assessment_attempts ?? assessment.max_attempts,
        cooldownRemainingMinutes: 0,
        activeAttemptId: null,
      },
    };
  }

  const now = Date.now();
  if (assessment.available_from && new Date(assessment.available_from).getTime() > now) {
    return {
      assessment,
      enrollment,
      eligibility: {
        canStart: false,
        reason: "Assessment availability window has not started yet.",
        attemptsUsed: 0,
        maxAttempts: snapshot?.max_assessment_attempts ?? assessment.max_attempts,
        cooldownRemainingMinutes: 0,
        activeAttemptId: null,
      },
    };
  }
  if (assessment.available_until && new Date(assessment.available_until).getTime() < now) {
    return {
      assessment,
      enrollment,
      eligibility: {
        canStart: false,
        reason: "Assessment availability window has ended.",
        attemptsUsed: 0,
        maxAttempts: snapshot?.max_assessment_attempts ?? assessment.max_attempts,
        cooldownRemainingMinutes: 0,
        activeAttemptId: null,
      },
    };
  }

  const { data: attempts } = await admin
    .from("assessment_attempts")
    .select("id, status, attempt_number, started_at, expires_at, submitted_at")
    .eq("assessment_id", assessmentId)
    .eq("enrollment_id", enrollment.id)
    .order("attempt_number", { ascending: false });

  const active = (attempts ?? []).find(
    (a) => a.status === "in_progress" && new Date(a.expires_at).getTime() > now
  );
  if (active) {
    return {
      assessment,
      enrollment,
      eligibility: {
        canStart: true,
        reason: "Resume your active assessment attempt.",
        attemptsUsed: attempts?.length ?? 0,
        maxAttempts: snapshot?.max_assessment_attempts ?? assessment.max_attempts,
        cooldownRemainingMinutes: 0,
        activeAttemptId: active.id,
      },
    };
  }

  const maxAttempts = snapshot?.max_assessment_attempts ?? assessment.max_attempts ?? 3;
  const attemptsUsed = attempts?.length ?? 0;
  if (attemptsUsed >= maxAttempts) {
    return {
      assessment,
      enrollment,
      eligibility: {
        canStart: false,
        reason: `Maximum attempts (${maxAttempts}) reached.`,
        attemptsUsed,
        maxAttempts,
        cooldownRemainingMinutes: 0,
        activeAttemptId: null,
      },
    };
  }

  const cooldownHours = snapshot?.retake_cooldown_hours ?? assessment.retake_cooldown_hours ?? 0;
  const lastSubmitted = attempts?.find((a) => a.submitted_at)?.submitted_at;
  if (lastSubmitted && cooldownHours > 0) {
    const unlockAt = new Date(lastSubmitted).getTime() + cooldownHours * 3600000;
    if (unlockAt > now) {
      const mins = Math.ceil((unlockAt - now) / 60000);
      return {
        assessment,
        enrollment,
        eligibility: {
          canStart: false,
          reason: `Retake cooldown active. Available in ${mins} minute(s).`,
          attemptsUsed,
          maxAttempts,
          cooldownRemainingMinutes: mins,
          activeAttemptId: null,
        },
      };
    }
  }

  return {
    assessment,
    enrollment,
    eligibility: {
      canStart: true,
      reason: "Assessment is unlocked and ready to start.",
      attemptsUsed,
      maxAttempts,
      cooldownRemainingMinutes: 0,
      activeAttemptId: null,
    },
  };
}

export async function startOrResumeAssessmentAttempt(userId: string, assessmentId: string) {
  const admin = createAdminSupabaseClient();
  const check = await checkInternAssessmentEligibility(userId, assessmentId);

  if (!check.eligibility.canStart || !check.assessment || !check.enrollment) {
    throw Object.assign(new Error(check.eligibility.reason), { status: 403 });
  }

  if (check.eligibility.activeAttemptId) {
    const { data: existing } = await admin
      .from("assessment_attempts")
      .select("*")
      .eq("id", check.eligibility.activeAttemptId)
      .single();
    return existing;
  }

  const assessment = check.assessment as {
    id: string;
    active_version_id: string | null;
    time_limit_minutes: number;
    question_count: number;
    randomize_questions: boolean;
    randomize_options: boolean;
  };
  const enrollment = check.enrollment as { id: string };

  const { data: questions } = await admin
    .from("assessment_questions")
    .select("id, question_type, display_order")
    .eq("assessment_id", assessmentId)
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  const qIdsAll = (questions ?? []).map((q) => q.id);
  const selectedQIds = (
    assessment.randomize_questions ? shuffleArray(qIdsAll) : qIdsAll
  ).slice(0, assessment.question_count || qIdsAll.length);

  if (selectedQIds.length === 0) {
    throw Object.assign(new Error("Assessment has no active questions configured."), { status: 400 });
  }

  const { data: opts } = await admin
    .from("assessment_answer_options")
    .select("question_id, option_key, display_order")
    .in("question_id", selectedQIds)
    .order("display_order", { ascending: true });

  const optionOrders: Record<string, string[]> = {};
  for (const qId of selectedQIds) {
    const qOpts = (opts ?? []).filter((o) => o.question_id === qId).map((o) => o.option_key);
    optionOrders[qId] = assessment.randomize_options ? shuffleArray(qOpts) : qOpts;
  }

  const nextAttemptNumber = check.eligibility.attemptsUsed + 1;
  const expiresAt = new Date(
    Date.now() + (assessment.time_limit_minutes || 45) * 60000
  ).toISOString();

  const { data: attempt, error } = await admin
    .from("assessment_attempts")
    .insert({
      assessment_id: assessmentId,
      assessment_version_id: assessment.active_version_id,
      enrollment_id: enrollment.id,
      student_id: userId,
      attempt_number: nextAttemptNumber,
      question_order: selectedQIds,
      option_orders: optionOrders,
      status: "in_progress",
      expires_at: expiresAt,
    })
    .select("*")
    .single();

  if (error || !attempt) {
    throw Object.assign(new Error(error?.message ?? "Failed to start assessment attempt."), {
      status: 500,
    });
  }

  await writeAuditLog({
    actorId: userId,
    action: "assessment.attempt_started",
    entityType: "assessment_attempt",
    entityId: attempt.id,
    updatedValues: { assessment_id: assessmentId, attempt_number: nextAttemptNumber },
  });

  return attempt;
}

export async function submitAndGradeAttempt(userId: string, attemptId: string) {
  const admin = createAdminSupabaseClient();

  const { data: attempt } = await admin
    .from("assessment_attempts")
    .select("*, assessment:assessments(id, title, passing_percentage, release_answers_after_submit)")
    .eq("id", attemptId)
    .eq("student_id", userId)
    .maybeSingle();

  if (!attempt) {
    throw Object.assign(new Error("Attempt not found."), { status: 404 });
  }

  if (attempt.status !== "in_progress") {
    const { data: existingResult } = await admin
      .from("assessment_results")
      .select("*")
      .eq("attempt_id", attemptId)
      .maybeSingle();
    return { attempt, result: existingResult, alreadySubmitted: true };
  }

  const questionIds = Array.isArray(attempt.question_order)
    ? (attempt.question_order as string[])
    : [];

  const [{ data: questions }, { data: answerKeys }, { data: responses }] = await Promise.all([
    admin.from("assessment_questions").select("*").in("id", questionIds),
    admin.from("assessment_answer_keys").select("*").in("question_id", questionIds),
    admin.from("assessment_responses").select("*").eq("attempt_id", attemptId),
  ]);

  const keyMap = new Map((answerKeys ?? []).map((k) => [k.question_id, k]));
  const respMap = new Map((responses ?? []).map((r) => [r.question_id, r]));

  let totalMarks = 0;
  let obtainedMarks = 0;
  let hasSubjective = false;

  for (const q of questions ?? []) {
    totalMarks += Number(q.marks || 0);
    const resp = respMap.get(q.id);
    const key = keyMap.get(q.id);

    if (q.question_type === "short_answer" || q.question_type === "practical") {
      hasSubjective = true;
      await admin.from("assessment_reviews").upsert(
        {
          attempt_id: attemptId,
          question_id: q.id,
          max_marks: q.marks,
          awarded_marks: 0,
          status: "pending",
        },
        { onConflict: "attempt_id,question_id" }
      );
      continue;
    }

    const correctKeys = Array.isArray(key?.correct_option_keys)
      ? ([...key.correct_option_keys] as string[]).sort()
      : [];
    const selectedKeys = Array.isArray(resp?.selected_option_keys)
      ? ([...resp.selected_option_keys] as string[]).sort()
      : [];

    const isCorrect =
      correctKeys.length > 0 &&
      correctKeys.length === selectedKeys.length &&
      correctKeys.every((val, idx) => val === selectedKeys[idx]);

    const awarded = isCorrect ? Number(q.marks || 0) : 0;
    obtainedMarks += awarded;

    await admin.from("assessment_responses").upsert(
      {
        attempt_id: attemptId,
        question_id: q.id,
        selected_option_keys: resp?.selected_option_keys ?? [],
        text_response: resp?.text_response ?? null,
        marked_for_review: resp?.marked_for_review ?? false,
        is_correct: isCorrect,
        awarded_marks: awarded,
      },
      { onConflict: "attempt_id,question_id" }
    );
  }

  const assessmentObj = (Array.isArray(attempt.assessment)
    ? attempt.assessment[0]
    : attempt.assessment) as { id: string; title: string; passing_percentage: number };
  const passingPct = assessmentObj?.passing_percentage ?? 70;
  const pct = totalMarks > 0 ? Number(((obtainedMarks / totalMarks) * 100).toFixed(2)) : 0;
  const gradingStatus = hasSubjective ? "pending_manual_review" : "graded";
  const passed = !hasSubjective && pct >= passingPct;
  const nowIso = new Date().toISOString();

  await admin
    .from("assessment_attempts")
    .update({
      status: hasSubjective ? "pending_review" : "graded",
      submitted_at: nowIso,
    })
    .eq("id", attemptId);

  const { data: result } = await admin
    .from("assessment_results")
    .upsert(
      {
        attempt_id: attemptId,
        assessment_id: attempt.assessment_id,
        enrollment_id: attempt.enrollment_id,
        student_id: userId,
        total_marks: totalMarks,
        obtained_marks: obtainedMarks,
        percentage: pct,
        passing_percentage: passingPct,
        passed,
        grading_status: gradingStatus,
        graded_at: nowIso,
      },
      { onConflict: "attempt_id" }
    )
    .select("*")
    .single();

  await evaluateProgramCompletionEligibility(attempt.enrollment_id, userId);

  await createNotification({
    userId,
    eventType: hasSubjective
      ? "assessment_submitted"
      : passed
      ? "assessment_passed"
      : "assessment_failed",
    title: hasSubjective
      ? `Assessment Submitted: ${assessmentObj?.title}`
      : passed
      ? `Assessment Passed (${pct}%)`
      : `Assessment Result: ${pct}%`,
    message: hasSubjective
      ? "Your objective answers were graded and subjective responses are queued for reviewer grading."
      : passed
      ? `You scored ${pct}% (required ${passingPct}%).`
      : `You scored ${pct}% (required ${passingPct}%). Check retake options.`,
    linkUrl: `/intern/assessment/results/${attemptId}`,
  });

  await writeAuditLog({
    actorId: userId,
    action: hasSubjective
      ? "assessment.submitted"
      : passed
      ? "assessment.passed"
      : "assessment.failed",
    entityType: "assessment_attempt",
    entityId: attemptId,
    updatedValues: { percentage: pct, passed, grading_status: gradingStatus },
  });

  return { attempt, result, alreadySubmitted: false };
}
