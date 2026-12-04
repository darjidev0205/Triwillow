import { NextResponse } from "next/server";
import { getAuthenticatedContext, createNotification } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createApplicationSchema } from "@/validators/student";
import { createEnrollmentFromProgram } from "@/services/enrollment-service";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createAdminSupabaseClient();
  const { data, error } = await admin
    .from("applications")
    .select("*, program:programs(title, slug, duration_days, required_projects_count), domain:domains(name, slug)")
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ applications: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = createApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid application input" },
      { status: 400 }
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: program } = await admin
    .from("programs")
    .select("*")
    .eq("id", parsed.data.program_id)
    .eq("is_published", true)
    .is("deleted_at", null)
    .maybeSingle();

  if (!program) {
    return NextResponse.json({ error: "Program not found or not published." }, { status: 404 });
  }
  if (!program.application_open) {
    return NextResponse.json({ error: "Applications are closed for this program." }, { status: 400 });
  }

  // Prevent duplicate active enrollment or pending application in same program
  const { data: activeEnrollment } = await admin
    .from("enrollments")
    .select("id")
    .eq("student_id", ctx.userId)
    .eq("program_id", program.id)
    .in("status", ["not_started", "active", "paused"])
    .maybeSingle();

  if (activeEnrollment) {
    return NextResponse.json(
      { error: "You are already enrolled in this program." },
      { status: 409 }
    );
  }

  const { data: pendingApp } = await admin
    .from("applications")
    .select("id")
    .eq("student_id", ctx.userId)
    .eq("program_id", program.id)
    .in("status", ["submitted", "under_review"])
    .maybeSingle();

  if (pendingApp) {
    return NextResponse.json(
      { error: "You already have a pending application for this program." },
      { status: 409 }
    );
  }

  const autoApprove = Boolean(program.auto_approve_applications);

  const { data: application, error: appErr } = await admin
    .from("applications")
    .insert({
      student_id: ctx.userId,
      program_id: program.id,
      domain_id: program.domain_id,
      status: autoApprove ? "approved" : "submitted",
      motivation: parsed.data.motivation,
      experience_level: parsed.data.experience_level,
      portfolio_link: parsed.data.portfolio_link || null,
      submitted_at: new Date().toISOString(),
      reviewed_at: autoApprove ? new Date().toISOString() : null,
      reviewer_notes: autoApprove ? "Automatically approved per program configuration." : null,
    })
    .select("*")
    .single();

  if (appErr || !application) {
    return NextResponse.json({ error: "Could not save application." }, { status: 500 });
  }

  await createNotification({
    userId: ctx.userId,
    eventType: autoApprove ? "application_approved" : "application_submitted",
    title: autoApprove ? "Application Approved" : "Application Submitted",
    message: autoApprove
      ? `Your application for ${program.title} was approved.`
      : `Your application for ${program.title} has been submitted for review.`,
    linkUrl: "/dashboard/programs",
  });

  await sendTransactionalEmail({
    to: ctx.email,
    template: autoApprove ? "application_approved" : "application_confirmation",
    subject: autoApprove
      ? `Application Approved — ${program.title}`
      : `Application Received — ${program.title}`,
    idempotencyKey: `application:${application.id}:${application.status}`,
    html: buildBrandedEmailHtml(
      autoApprove ? "Application Approved" : "Application Received",
      `<p>Hi ${ctx.profile.full_name},</p>
       <p>Your application for <strong>${program.title}</strong> is currently <strong>${application.status.toUpperCase()}</strong>.</p>`
    ),
  });

  let enrollment = null;
  if (autoApprove) {
    enrollment = await createEnrollmentFromProgram({
      studentId: ctx.userId,
      studentEmail: ctx.email,
      studentName: ctx.profile.full_name,
      programId: program.id,
      applicationId: application.id,
    });
  }

  return NextResponse.json({ application, enrollment }, { status: 201 });
}

export async function PATCH(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { application_id, action } = await request.json();
  if (!application_id || action !== "withdraw") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const admin = createAdminSupabaseClient();
  const { data: app } = await admin
    .from("applications")
    .select("*")
    .eq("id", application_id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!app || !["draft", "submitted"].includes(app.status)) {
    return NextResponse.json({ error: "Application cannot be withdrawn." }, { status: 400 });
  }

  const { data: updated, error } = await admin
    .from("applications")
    .update({ status: "withdrawn" })
    .eq("id", app.id)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ application: updated });
}
