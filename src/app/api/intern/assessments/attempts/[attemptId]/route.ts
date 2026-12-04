import { NextResponse } from "next/server";
import { assertActiveInternApi } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { submitAndGradeAttempt } from "@/services/phase4-assessment-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { attemptId } = await context.params;
  const admin = createAdminSupabaseClient();

  const { data: attempt } = await admin
    .from("assessment_attempts")
    .select("*, assessment:assessments(id, title, instructions, time_limit_minutes, passing_percentage)")
    .eq("id", attemptId)
    .eq("student_id", auth.ctx.userId)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
  }

  const questionIds = Array.isArray(attempt.question_order)
    ? (attempt.question_order as string[])
    : [];

  // Strictly exclude assessment_answer_keys!
  const [{ data: questions }, { data: options }, { data: responses }] = await Promise.all([
    admin
      .from("assessment_questions")
      .select("id, question_type, prompt, marks")
      .in("id", questionIds),
    admin
      .from("assessment_answer_options")
      .select("question_id, option_key, option_text")
      .in("question_id", questionIds),
    admin
      .from("assessment_responses")
      .select("question_id, selected_option_keys, text_response, marked_for_review")
      .eq("attempt_id", attemptId),
  ]);

  const qMap = new Map((questions ?? []).map((q) => [q.id, q]));
  const optionOrders = (attempt.option_orders ?? {}) as Record<string, string[]>;

  const orderedQuestions = questionIds
    .map((qId) => {
      const q = qMap.get(qId);
      if (!q) return null;
      const qOpts = (options ?? []).filter((o) => o.question_id === qId);
      const orderKeys = optionOrders[qId] ?? [];
      const sortedOpts =
        orderKeys.length > 0
          ? orderKeys
              .map((k) => qOpts.find((o) => o.option_key === k))
              .filter(Boolean)
          : qOpts;
      return {
        ...q,
        options: sortedOpts,
      };
    })
    .filter(Boolean);

  const remainingSeconds = Math.max(
    0,
    Math.floor((new Date(attempt.expires_at).getTime() - Date.now()) / 1000)
  );

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      assessment_id: attempt.assessment_id,
      attempt_number: attempt.attempt_number,
      status: attempt.status,
      started_at: attempt.started_at,
      expires_at: attempt.expires_at,
      remaining_seconds: remainingSeconds,
    },
    assessment: attempt.assessment,
    questions: orderedQuestions,
    responses: responses ?? [],
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { attemptId } = await context.params;
  const body = await request.json();
  const admin = createAdminSupabaseClient();

  const { data: attempt } = await admin
    .from("assessment_attempts")
    .select("id, status, expires_at, student_id, question_order")
    .eq("id", attemptId)
    .eq("student_id", auth.ctx.userId)
    .maybeSingle();

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found." }, { status: 404 });
  }

  if (attempt.status !== "in_progress") {
    return NextResponse.json({ error: "Attempt is already closed." }, { status: 400 });
  }

  // Server-side deadline check (15s grace for network latency)
  if (Date.now() > new Date(attempt.expires_at).getTime() + 15000) {
    await submitAndGradeAttempt(auth.ctx.userId, attemptId);
    return NextResponse.json(
      { error: "Attempt time expired. Your saved answers were auto-submitted.", expired: true },
      { status: 409 }
    );
  }

  const questionId = String(body.question_id ?? "");
  const allowedQuestions = Array.isArray(attempt.question_order)
    ? (attempt.question_order as string[])
    : [];
  if (!allowedQuestions.includes(questionId)) {
    return NextResponse.json({ error: "Invalid question for this attempt." }, { status: 400 });
  }

  const selectedKeys = Array.isArray(body.selected_option_keys)
    ? body.selected_option_keys.map(String)
    : [];
  const textResponse = typeof body.text_response === "string" ? body.text_response.slice(0, 5000) : null;
  const markedForReview = Boolean(body.marked_for_review);

  const { error } = await admin.from("assessment_responses").upsert(
    {
      attempt_id: attemptId,
      question_id: questionId,
      selected_option_keys: selectedKeys,
      text_response: textResponse,
      marked_for_review: markedForReview,
    },
    { onConflict: "attempt_id,question_id" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ saved: true });
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { attemptId } = await context.params;
  try {
    const out = await submitAndGradeAttempt(auth.ctx.userId, attemptId);
    return NextResponse.json(out);
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status ?? 500;
    const message = err instanceof Error ? err.message : "Failed to submit assessment";
    return NextResponse.json({ error: message }, { status });
  }
}
