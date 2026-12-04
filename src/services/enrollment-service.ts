import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createNotification } from "@/lib/auth/session";
import { buildBrandedEmailHtml, sendTransactionalEmail } from "@/emails/send-email";

export async function createEnrollmentFromProgram(params: {
  studentId: string;
  studentEmail: string;
  studentName: string;
  programId: string;
  applicationId?: string | null;
}) {
  const admin = createAdminSupabaseClient();

  // Prevent duplicate active enrollment in the exact same program
  const { data: existingActive } = await admin
    .from("enrollments")
    .select("id, status")
    .eq("student_id", params.studentId)
    .eq("program_id", params.programId)
    .in("status", ["not_started", "active", "paused"])
    .maybeSingle();

  if (existingActive) {
    throw new Error("You already have an active enrollment in this program.");
  }

  const { data: program, error: progErr } = await admin
    .from("programs")
    .select("*")
    .eq("id", params.programId)
    .single();

  if (progErr || !program) {
    throw new Error("Selected program not found.");
  }

  if (!program.active_version_id) {
    throw new Error("Selected program has no active published version.");
  }

  const { data: programVersion } = await admin
    .from("program_versions")
    .select("*")
    .eq("id", program.active_version_id)
    .single();

  const startDate = new Date();
  const durationDays = programVersion?.duration_days ?? program.duration_days;
  const endDate = new Date(startDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

  const { data: enrollment, error: enrErr } = await admin
    .from("enrollments")
    .insert({
      student_id: params.studentId,
      application_id: params.applicationId ?? null,
      program_id: program.id,
      program_version_id: program.active_version_id,
      domain_id: program.domain_id,
      status: "active",
      official_start_date: startDate.toISOString(),
      scheduled_end_date: endDate.toISOString(),
      required_projects_count:
        programVersion?.required_projects_count ?? program.required_projects_count,
      approved_projects_count: 0,
      progress_percentage: 0,
      certificate_eligible: false,
    })
    .select("*")
    .single();

  if (enrErr || !enrollment) {
    throw new Error(enrErr?.message || "Could not create enrollment.");
  }

  // Snapshot program projects into enrollment_projects
  const { data: progProjects } = await admin
    .from("program_projects")
    .select("project_id, project_version_id, is_mandatory")
    .eq("program_version_id", program.active_version_id);

  if (progProjects && progProjects.length > 0) {
    await admin.from("enrollment_projects").insert(
      progProjects.map((pp) => ({
        enrollment_id: enrollment.id,
        student_id: params.studentId,
        project_id: pp.project_id,
        project_version_id: pp.project_version_id,
        is_mandatory: pp.is_mandatory,
        status: "available",
      }))
    );
  }

  await createNotification({
    userId: params.studentId,
    eventType: "program_started",
    title: `Enrolled in ${program.title}`,
    message: `Your program is now active. Complete ${enrollment.required_projects_count} required projects before ${endDate.toDateString()}.`,
    linkUrl: "/dashboard/projects",
  });

  await sendTransactionalEmail({
    to: params.studentEmail,
    template: "program_enrollment",
    subject: `Program Enrollment Confirmed — ${program.title}`,
    idempotencyKey: `enrollment:${enrollment.id}`,
    html: buildBrandedEmailHtml(
      "Welcome to Your Program",
      `<p>Hi ${params.studentName},</p>
       <p>Your enrollment in <strong>${program.title}</strong> is now active.</p>
       <ul>
         <li><strong>Official Start Date:</strong> ${startDate.toDateString()}</li>
         <li><strong>Scheduled End Date:</strong> ${endDate.toDateString()}</li>
         <li><strong>Required Approved Projects:</strong> ${enrollment.required_projects_count}</li>
       </ul>`
    ),
  });

  return enrollment;
}
