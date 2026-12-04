import { NextResponse } from "next/server";
import { assertApiPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  correctAndReissueCertificate,
  issueCertificateIdempotent,
  revokeCertificate,
} from "@/services/certificate-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await assertApiPermission("certificates.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(request.url);
  const search = (url.searchParams.get("search") || "").trim().toLowerCase();
  const statusFilter = url.searchParams.get("status") || "";
  const format = url.searchParams.get("format") || "json";

  const admin = createAdminSupabaseClient();

  const [{ data: eligibleEnrollments }, { data: certificates }, { data: authInterns }, { data: jobs }] =
    await Promise.all([
      admin
        .from("enrollments")
        .select(
          "id, student_id, domain_id, official_start_date, scheduled_end_date, actual_completion_date, approved_projects_count, required_projects_count, domain:domains(name), program:programs(title)"
        )
        .eq("certificate_eligible", true)
        .eq("admin_restriction", false),
      admin
        .from("certificates")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(250),
      admin
        .from("authorized_interns")
        .select("user_id, intern_id, full_name, email, batch_name"),
      admin.from("certificate_issuance_jobs").select("id, status"),
    ]);

  const internByUser = new Map((authInterns ?? []).map((i) => [i.user_id, i]));
  const activeIssuedEnrollmentIds = new Set(
    (certificates ?? [])
      .filter((c) => ["issued", "reissued"].includes(c.status))
      .map((c) => c.enrollment_id)
  );

  const awaitingIssuance = (eligibleEnrollments ?? [])
    .filter((e) => !activeIssuedEnrollmentIds.has(e.id))
    .map((e) => {
      const intern = internByUser.get(e.student_id);
      const dom = (Array.isArray(e.domain) ? e.domain[0] : e.domain) as { name?: string } | null;
      const prog = (Array.isArray(e.program) ? e.program[0] : e.program) as { title?: string } | null;
      return {
        enrollment_id: e.id,
        intern_id: intern?.intern_id ?? "N/A",
        full_name: intern?.full_name ?? "Intern",
        email: intern?.email ?? "",
        domain_name: dom?.name ?? "Domain",
        program_title: prog?.title ?? "Program",
        actual_completion_date: e.actual_completion_date,
      };
    });

  const enrichedCerts = (certificates ?? []).map((c) => {
    const intern = internByUser.get(c.student_id);
    return {
      ...c,
      email: intern?.email ?? "",
      batch_name: intern?.batch_name ?? "—",
    };
  });

  const filteredCerts = enrichedCerts.filter((c) => {
    if (statusFilter && c.status !== statusFilter) return false;
    if (search) {
      const hay = `${c.certificate_reference ?? ""} ${c.verification_id} ${c.intern_id ?? ""} ${c.student_full_name} ${c.email}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  const stats = {
    totalEligible: (eligibleEnrollments ?? []).length,
    awaitingIssuance: awaitingIssuance.length,
    issued: enrichedCerts.filter((c) => c.status === "issued" || c.status === "reissued").length,
    reissued: enrichedCerts.filter((c) => c.status === "reissued").length,
    revoked: enrichedCerts.filter((c) => c.status === "revoked").length,
    generationFailed:
      enrichedCerts.filter((c) => c.status === "generation_failed").length +
      (jobs ?? []).filter((j) => j.status === "failed").length,
    totalInternDownloads: enrichedCerts.reduce((s, c) => s + (c.intern_download_count || 0), 0),
    notDownloadedYet: enrichedCerts.filter(
      (c) => (c.status === "issued" || c.status === "reissued") && (c.intern_download_count || 0) === 0
    ).length,
    emailFailures: enrichedCerts.filter((c) => c.email_status === "failed").length,
  };

  if (format === "csv") {
    const header = [
      "Certificate ID",
      "Verification ID",
      "Intern ID",
      "Candidate Name",
      "Email",
      "Domain",
      "Completion Date",
      "Issue Date",
      "Status",
      "Intern Downloads",
      "Email Status",
    ].join(",");

    const lines = filteredCerts.map((c) =>
      [
        c.certificate_reference || c.verification_id,
        c.verification_id,
        c.intern_id || "",
        `"${String(c.student_full_name).replace(/"/g, '""')}"`,
        c.email,
        `"${String(c.domain_name || c.program_name).replace(/"/g, '""')}"`,
        String(c.actual_completion_date || "").slice(0, 10),
        String(c.issue_date || "").slice(0, 10),
        c.status,
        c.intern_download_count || 0,
        c.email_status || "pending",
      ].join(",")
    );

    return new NextResponse([header, ...lines].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="triwillo-certificates.csv"',
      },
    });
  }

  return NextResponse.json({
    stats,
    awaitingIssuance,
    certificates: filteredCerts,
  });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("certificates.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const action = String(body.action ?? "");

  try {
    if (action === "issue" && body.enrollment_id) {
      const out = await issueCertificateIdempotent({
        enrollmentId: String(body.enrollment_id),
        actorId: auth.ctx.userId,
        mode: "manual",
        reason: body.reason ? String(body.reason) : "Manual administrator issuance",
        attachPdfToEmail: Boolean(body.attach_pdf),
      });
      return NextResponse.json(out);
    }

    if (action === "reissue" && body.certificate_id) {
      const out = await correctAndReissueCertificate({
        certificateId: String(body.certificate_id),
        actorId: auth.ctx.userId,
        reason: String(body.reason || "Administrator reissuance"),
        studentFullName: body.student_full_name ? String(body.student_full_name) : undefined,
      });
      return NextResponse.json(out);
    }

    if (action === "revoke" && body.certificate_id) {
      const out = await revokeCertificate({
        certificateId: String(body.certificate_id),
        actorId: auth.ctx.userId,
        reason: String(body.reason || ""),
      });
      return NextResponse.json(out);
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Certificate operation failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
