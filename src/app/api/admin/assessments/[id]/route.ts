import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertApiPermission("projects.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const admin = createAdminSupabaseClient();

  const [{ data: assessment }, { data: questions }] = await Promise.all([
    admin.from("assessments").select("*, domain:domains(id, name, slug)").eq("id", id).maybeSingle(),
    admin
      .from("assessment_questions")
      .select("*, options:assessment_answer_options(*), answer_key:assessment_answer_keys(*)")
      .eq("assessment_id", id)
      .order("display_order", { ascending: true }),
  ]);

  if (!assessment) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }

  return NextResponse.json({ assessment, questions: questions ?? [] });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertApiPermission("projects.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await request.json();
  const admin = createAdminSupabaseClient();

  if (body.action === "add_question") {
    const q = body.question as {
      question_type: string;
      prompt: string;
      marks: number;
      options?: Array<{ option_key: string; option_text: string }>;
      correct_option_keys?: string[];
      explanation?: string;
    };
    if (!q?.prompt?.trim()) {
      return NextResponse.json({ error: "Question prompt is required." }, { status: 400 });
    }

    const { count } = await admin
      .from("assessment_questions")
      .select("id", { count: "exact", head: true })
      .eq("assessment_id", id);

    const { data: insertedQ, error } = await admin
      .from("assessment_questions")
      .insert({
        assessment_id: id,
        question_type: q.question_type || "mcq",
        prompt: q.prompt.trim(),
        marks: Math.max(1, Number(q.marks || 10)),
        display_order: (count ?? 0) + 1,
      })
      .select("*")
      .single();

    if (error || !insertedQ) {
      return NextResponse.json({ error: error?.message ?? "Failed to add question." }, { status: 500 });
    }

    if (q.options?.length) {
      await admin.from("assessment_answer_options").insert(
        q.options.map((o, idx) => ({
          question_id: insertedQ.id,
          option_key: o.option_key,
          option_text: o.option_text,
          display_order: idx + 1,
        }))
      );
    }

    await admin.from("assessment_answer_keys").insert({
      question_id: insertedQ.id,
      correct_option_keys: q.correct_option_keys ?? [],
      explanation: q.explanation ?? "",
    });

    return NextResponse.json({ question: insertedQ });
  }

  if (body.action === "delete_question" && body.question_id) {
    await admin
      .from("assessment_questions")
      .delete()
      .eq("id", String(body.question_id))
      .eq("assessment_id", id);
    return NextResponse.json({ deleted: true });
  }

  // Update metadata / publish / archive
  const updates: Record<string, unknown> = {};
  const allowedFields = [
    "title",
    "description",
    "instructions",
    "passing_percentage",
    "time_limit_minutes",
    "question_count",
    "randomize_questions",
    "randomize_options",
    "max_attempts",
    "retake_cooldown_hours",
    "release_answers_after_submit",
    "status",
    "available_from",
    "available_until",
  ];
  for (const f of allowedFields) {
    if (body[f] !== undefined) updates[f] = body[f];
  }

  const { data: updated, error } = await admin
    .from("assessments")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: error?.message ?? "Update failed." }, { status: 500 });
  }

  if (updates.status === "published") {
    const { data: qs } = await admin
      .from("assessment_questions")
      .select("id, marks")
      .eq("assessment_id", id)
      .eq("is_active", true);
    const totalMarks = (qs ?? []).reduce((s, r) => s + Number(r.marks || 0), 0);
    const { count: verCount } = await admin
      .from("assessment_versions")
      .select("id", { count: "exact", head: true })
      .eq("assessment_id", id);

    const { data: ver } = await admin
      .from("assessment_versions")
      .insert({
        assessment_id: id,
        version_number: (verCount ?? 0) + 1,
        title: updated.title,
        instructions: updated.instructions,
        passing_percentage: updated.passing_percentage,
        time_limit_minutes: updated.time_limit_minutes,
        total_marks: totalMarks,
        created_by: auth.ctx.userId,
      })
      .select("id")
      .single();

    if (ver) {
      await admin.from("assessments").update({ active_version_id: ver.id }).eq("id", id);
    }
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "assessment.updated",
    entityType: "assessment",
    entityId: id,
    updatedValues: updates,
  });

  return NextResponse.json({ assessment: updated });
}
