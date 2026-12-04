import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET() {
  const auth = await assertApiPermission("projects.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const [{ data: assessments }, { data: domains }, { data: questions }] = await Promise.all([
    admin
      .from("assessments")
      .select("*, domain:domains(id, name, slug, accent_color)")
      .order("created_at", { ascending: false }),
    admin.from("domains").select("id, name, slug").order("name"),
    admin.from("assessment_questions").select("id, assessment_id"),
  ]);

  const countMap = new Map<string, number>();
  for (const q of questions ?? []) {
    countMap.set(q.assessment_id, (countMap.get(q.assessment_id) ?? 0) + 1);
  }

  return NextResponse.json({
    domains: domains ?? [],
    assessments: (assessments ?? []).map((a) => ({
      ...a,
      actual_question_count: countMap.get(a.id) ?? 0,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("projects.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const admin = createAdminSupabaseClient();

  // Duplicate existing assessment if duplicate_from_id is provided
  if (body.duplicate_from_id) {
    const srcId = String(body.duplicate_from_id);
    const { data: src } = await admin.from("assessments").select("*").eq("id", srcId).maybeSingle();
    if (!src) {
      return NextResponse.json({ error: "Source assessment not found." }, { status: 404 });
    }

    const { data: dup, error } = await admin
      .from("assessments")
      .insert({
        domain_id: src.domain_id,
        program_id: src.program_id,
        title: `${src.title} (Copy)`,
        slug: `${src.slug}-copy-${Date.now().toString(36)}`,
        description: src.description,
        instructions: src.instructions,
        assessment_mode: src.assessment_mode,
        passing_percentage: src.passing_percentage,
        time_limit_minutes: src.time_limit_minutes,
        question_count: src.question_count,
        randomize_questions: src.randomize_questions,
        randomize_options: src.randomize_options,
        max_attempts: src.max_attempts,
        retake_cooldown_hours: src.retake_cooldown_hours,
        status: "draft",
        created_by: auth.ctx.userId,
      })
      .select("*")
      .single();

    if (error || !dup) {
      return NextResponse.json({ error: error?.message ?? "Duplicate failed." }, { status: 500 });
    }

    const { data: srcQuestions } = await admin
      .from("assessment_questions")
      .select("*")
      .eq("assessment_id", srcId);

    for (const q of srcQuestions ?? []) {
      const { data: newQ } = await admin
        .from("assessment_questions")
        .insert({
          assessment_id: dup.id,
          question_type: q.question_type,
          prompt: q.prompt,
          marks: q.marks,
          display_order: q.display_order,
          question_set: q.question_set,
          is_active: q.is_active,
        })
        .select("*")
        .single();
      if (!newQ) continue;

      const [{ data: opts }, { data: key }] = await Promise.all([
        admin.from("assessment_answer_options").select("*").eq("question_id", q.id),
        admin.from("assessment_answer_keys").select("*").eq("question_id", q.id).maybeSingle(),
      ]);

      if (opts?.length) {
        await admin.from("assessment_answer_options").insert(
          opts.map((o) => ({
            question_id: newQ.id,
            option_key: o.option_key,
            option_text: o.option_text,
            display_order: o.display_order,
          }))
        );
      }
      if (key) {
        await admin.from("assessment_answer_keys").insert({
          question_id: newQ.id,
          correct_option_keys: key.correct_option_keys,
          expected_keywords: key.expected_keywords,
          explanation: key.explanation,
          grading_rubric: key.grading_rubric,
        });
      }
    }

    return NextResponse.json({ assessment: dup });
  }

  const title = String(body.title ?? "").trim();
  const domainId = String(body.domain_id ?? "");
  if (!title || !domainId) {
    return NextResponse.json({ error: "Title and domain are required." }, { status: 400 });
  }

  const slug =
    String(body.slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Date.now().toString(36);

  const { data: assessment, error } = await admin
    .from("assessments")
    .insert({
      domain_id: domainId,
      program_id: body.program_id ? String(body.program_id) : null,
      title,
      slug,
      description: String(body.description ?? ""),
      instructions: String(
        body.instructions || "Read each question carefully. Answers are auto-saved."
      ),
      assessment_mode: body.assessment_mode || "objective_and_practical",
      passing_percentage: Number(body.passing_percentage ?? 70),
      time_limit_minutes: Number(body.time_limit_minutes ?? 45),
      question_count: Number(body.question_count ?? 10),
      randomize_questions: Boolean(body.randomize_questions ?? true),
      randomize_options: Boolean(body.randomize_options ?? true),
      max_attempts: Number(body.max_attempts ?? 3),
      retake_cooldown_hours: Number(body.retake_cooldown_hours ?? 12),
      release_answers_after_submit: Boolean(body.release_answers_after_submit ?? true),
      status: body.status === "published" ? "published" : "draft",
      created_by: auth.ctx.userId,
    })
    .select("*")
    .single();

  if (error || !assessment) {
    return NextResponse.json({ error: error?.message ?? "Failed to create." }, { status: 500 });
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "assessment.created",
    entityType: "assessment",
    entityId: assessment.id,
    updatedValues: { title, domain_id: domainId },
  });

  return NextResponse.json({ assessment });
}
