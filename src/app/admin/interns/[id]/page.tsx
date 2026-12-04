import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { InternDetailClient } from "@/components/admin/intern-detail-client";

export default async function AdminInternDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePermission("students.view");
  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const { data: intern } = await admin
    .from("authorized_interns")
    .select("*, domain:domains(id, name, accent_color, default_duration_days)")
    .eq("id", id)
    .maybeSingle();

  if (!intern) notFound();

  const [
    { data: domains },
    { data: payments },
    { data: domainHistory },
    { data: activityLogs },
    { data: enrollment },
    { data: emailEvents },
    { data: certDownloads },
    { count: availableProjectsCount },
  ] = await Promise.all([
    admin
      .from("domains")
      .select("id, name, accent_color, default_duration_days")
      .is("deleted_at", null)
      .order("display_order", { ascending: true }),
    admin
      .from("payment_records")
      .select("*")
      .eq("authorized_intern_id", id)
      .order("created_at", { ascending: false }),
    admin
      .from("domain_change_history")
      .select(
        "*, previous_domain:domains!domain_change_history_previous_domain_id_fkey(name), new_domain:domains!domain_change_history_new_domain_id_fkey(name)"
      )
      .eq("authorized_intern_id", id)
      .order("created_at", { ascending: false }),
    admin
      .from("intern_activity_logs")
      .select("*")
      .eq("authorized_intern_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("enrollments")
      .select("*")
      .eq("authorized_intern_id", id)
      .maybeSingle(),
    admin
      .from("email_events")
      .select("id, template_name, status, last_error, created_at")
      .ilike("recipient_email", intern.email)
      .order("created_at", { ascending: false })
      .limit(15),
    admin
      .from("certificate_download_events")
      .select("*")
      .eq("authorized_intern_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
    intern.assigned_domain_id
      ? admin
          .from("projects")
          .select("id", { count: "exact", head: true })
          .eq("domain_id", intern.assigned_domain_id)
          .eq("is_published", true)
          .eq("is_archived", false)
          .is("deleted_at", null)
      : Promise.resolve({ count: 0 }),
  ]);

  const [
    { data: enrollmentProjects },
    { data: latestOfferLetter },
    { data: latestEmailEvent },
    { data: latestInvitation },
    { data: internSubmissions },
    { data: eligibility },
    { data: issuedCertificate },
  ] = await Promise.all([
      enrollment?.id
        ? admin
            .from("enrollment_projects")
            .select("*, project:projects(code, title, difficulty)")
            .eq("enrollment_id", enrollment.id)
            .order("updated_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      admin
        .from("offer_letters")
        .select("*")
        .eq("authorized_intern_id", id)
        .in("document_status", ["generated", "issued"])
        .order("version_number", { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from("onboarding_email_events")
        .select("*")
        .eq("authorized_intern_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      admin
        .from("account_invitations")
        .select("id, purpose, expires_at, used_at, revoked_at, created_at")
        .eq("authorized_intern_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      enrollment?.id
        ? admin
            .from("submissions")
            .select("id, version_number, status, submitted_at, project:projects(code, title), reviews:submission_reviews(decision, total_score, feedback)")
            .eq("enrollment_id", enrollment.id)
            .neq("status", "draft")
            .order("submitted_at", { ascending: false })
        : Promise.resolve({ data: [] }),
      enrollment?.id
        ? admin
            .from("certificate_eligibility")
            .select("*")
            .eq("enrollment_id", enrollment.id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      enrollment?.id
        ? admin
            .from("certificates")
            .select("*")
            .eq("enrollment_id", enrollment.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const epList = enrollmentProjects ?? [];
  const selectedCount = epList.length;
  const startedCount = epList.filter((ep) =>
    ["in_progress", "submitted", "under_review", "revision_required", "approved"].includes(ep.status)
  ).length;
  const avgPersonalPct =
    epList.length > 0
      ? Math.round(
          epList.reduce((sum, ep) => sum + (ep.personal_progress_percentage ?? 0), 0) /
            epList.length
        )
      : 0;

  return (
    <div className="space-y-8">
      <InternDetailClient
        intern={intern}
        domains={domains ?? []}
        payments={payments ?? []}
        domainHistory={domainHistory ?? []}
        activityLogs={activityLogs ?? []}
        enrollment={enrollment ?? null}
        emailEvents={emailEvents ?? []}
        certificateDownloads={certDownloads ?? []}
        canManage={hasPermission(ctx, "students.manage")}
      />

      {/* Offer Letter & Onboarding Delivery Tracking */}
      <div className="border border-white/10 bg-[#0F131D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Offer Letter &amp; Onboarding Delivery
            </h2>
            <p className="text-xs text-white/60">
              Document status and transactional email delivery are tracked independently of account activation.
            </p>
          </div>
          {latestOfferLetter && (
            <div className="flex flex-wrap gap-2">
              <a
                href={`/api/admin/offer-letters/${latestOfferLetter.id}/pdf?inline=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10"
              >
                Preview Offer Letter
              </a>
              <a
                href={`/api/admin/offer-letters/${latestOfferLetter.id}/pdf`}
                className="bg-[#4285F4] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#3367D6]"
              >
                Download PDF
              </a>
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-white/10 bg-white/[0.02] p-3">
            <p className="text-white/50">Offer Letter Generated</p>
            <p className="mt-1 font-bold text-white">
              {latestOfferLetter ? `Yes (${latestOfferLetter.reference_number})` : "No"}
            </p>
          </div>
          <div className="border border-white/10 bg-white/[0.02] p-3">
            <p className="text-white/50">Document Status</p>
            <p className="mt-1 font-bold uppercase text-white">
              {latestOfferLetter?.document_status ?? "Not Generated"}
            </p>
          </div>
          <div className="border border-white/10 bg-white/[0.02] p-3">
            <p className="text-white/50">Email Delivery Status</p>
            <p className="mt-1 font-bold uppercase text-white">
              {latestEmailEvent?.delivery_status?.replaceAll("_", " ") ?? "Not Sent"}
            </p>
            {latestEmailEvent?.failure_reason && (
              <p className="mt-1 text-[11px] text-[#FCA5A5]">{latestEmailEvent.failure_reason}</p>
            )}
          </div>
          <div className="border border-white/10 bg-white/[0.02] p-3">
            <p className="text-white/50">Attempts &amp; Provider ID</p>
            <p className="mt-1 font-bold text-white">
              {latestEmailEvent?.attempt_count ?? 0} attempt(s)
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-white/50">
              {latestEmailEvent?.provider_message_id ?? "—"}
            </p>
          </div>
          <div className="border border-white/10 bg-white/[0.02] p-3">
            <p className="text-white/50">Latest Security Link</p>
            <p className="mt-1 font-bold uppercase text-white">
              {!latestInvitation
                ? "None"
                : latestInvitation.used_at
                ? `Used (${latestInvitation.purpose})`
                : latestInvitation.revoked_at
                ? `Revoked (${latestInvitation.purpose})`
                : new Date(latestInvitation.expires_at).getTime() < Date.now()
                ? `Expired (${latestInvitation.purpose})`
                : `Active (${latestInvitation.purpose})`}
            </p>
            {latestInvitation && (
              <p className="mt-0.5 text-[10px] text-white/50">
                Expires {new Date(latestInvitation.expires_at).toLocaleString()}
              </p>
            )}
          </div>
          <div className="border border-white/10 bg-white/[0.02] p-3">
            <p className="text-white/50">Account Activation</p>
            <p className="mt-1 font-bold uppercase text-white">
              {intern.activated_at ? "Activated" : "Activation Pending"}
            </p>
            <p className="mt-0.5 text-[10px] text-white/50">
              {intern.activated_at
                ? new Date(intern.activated_at).toLocaleString()
                : "Awaiting password setup"}
            </p>
          </div>
          <div className="border border-white/10 bg-white/[0.02] p-3">
            <p className="text-white/50">First / Last Login</p>
            <p className="mt-1 text-[11px] text-white/80">
              First: {intern.first_login_at ? new Date(intern.first_login_at).toLocaleString() : "—"}
            </p>
            <p className="mt-0.5 text-[11px] text-white/60">
              Last: {intern.last_login_at ? new Date(intern.last_login_at).toLocaleString() : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Phase 2: Project Activity & Milestone Progress (Self-Reported vs Verified) */}
      <div className="border border-white/10 bg-[#0F131D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Project Workspace Activity & Progress
            </h2>
            <p className="text-xs text-white/60">
              Self-reported milestone progress is tracked separately from Phase 3 verified approvals.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="border border-white/15 bg-white/5 px-3 py-1 text-white/80">
              Available: <strong>{availableProjectsCount ?? 0}</strong>
            </span>
            <span className="border border-white/15 bg-white/5 px-3 py-1 text-white/80">
              Required: <strong>{enrollment?.required_projects_count ?? 4}</strong>
            </span>
            <span className="border border-white/15 bg-white/5 px-3 py-1 text-white/80">
              Selected: <strong>{selectedCount}</strong>
            </span>
            <span className="border border-[#34A853]/40 bg-[#34A853]/15 px-3 py-1 text-[#34A853]">
              Started: <strong>{startedCount}</strong> ({avgPersonalPct}% avg milestones)
            </span>
            <span className="border border-[#4285F4]/40 bg-[#4285F4]/15 px-3 py-1 text-[#4285F4]">
              Verified Approved: <strong>{enrollment?.approved_projects_count ?? 0}</strong> (
              {enrollment?.progress_percentage ?? 0}%)
            </span>
          </div>
        </div>

        {epList.length === 0 ? (
          <p className="mt-4 text-xs text-white/50">
            This intern has not selected or started any projects yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[11px] uppercase text-white/55">
                <tr>
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Personal Milestones</th>
                  <th className="py-2">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {epList.map((ep) => {
                  const proj = (Array.isArray(ep.project) ? ep.project[0] : ep.project) as {
                    code?: string;
                    title?: string;
                  } | null;
                  return (
                    <tr key={ep.id}>
                      <td className="py-2.5 pr-4 font-semibold text-white">
                        {proj?.code} — {proj?.title}
                      </td>
                      <td className="py-2.5 pr-4 uppercase text-white/75">
                        {String(ep.status).replace("_", " ")}
                      </td>
                      <td className="py-2.5 pr-4 text-[#34A853]">
                        {ep.personal_progress_percentage ?? 0}% (self-reported)
                      </td>
                      <td className="py-2.5 text-white/60">
                        {ep.last_activity_at
                          ? new Date(ep.last_activity_at).toLocaleString()
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {/* Phase 3: Submissions, Scores & Completion Eligibility */}
      <div className="border border-white/10 bg-[#0F131D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Submissions, Evaluations &amp; Completion Eligibility
            </h2>
            <p className="text-xs text-white/60">
              {eligibility?.status_message || "Verified progress updates automatically upon project approval."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {enrollment?.id && (
              <>
                <Link
                  href={`/admin/completions/${enrollment.id}`}
                  className="border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white hover:border-[#4285F4]"
                >
                  Performance &amp; Completion Review →
                </Link>
                <a
                  href={`/api/admin/completions/${enrollment.id}?format=pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white hover:border-[#34A853]"
                >
                  Completion Summary PDF
                </a>
              </>
            )}
            <span className="border border-[#4285F4]/40 bg-[#4285F4]/15 px-3 py-1 text-xs font-bold text-[#60A5FA]">
              {eligibility?.eligible_for_completion
                ? "Eligible for program completion"
                : eligibility?.required_projects_met
                ? "Project requirements completed"
              : "In Progress"}
          </span>
          </div>
        </div>

        {(internSubmissions ?? []).length === 0 ? (
          <p className="mt-4 text-xs text-white/50">No project submissions yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[11px] uppercase text-white/55">
                <tr>
                  <th className="py-2 pr-4">Project</th>
                  <th className="py-2 pr-4">Version</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Score</th>
                  <th className="py-2 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {(internSubmissions ?? []).map((s) => {
                  const p = (Array.isArray(s.project) ? s.project[0] : s.project) as {
                    code?: string;
                    title?: string;
                  } | null;
                  const revs = Array.isArray(s.reviews) ? s.reviews : [];
                  const rev = revs[0] as { total_score?: number } | undefined;
                  return (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-4 font-semibold text-white">
                        {p?.code} — {p?.title}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-white/75">v{s.version_number}</td>
                      <td className="py-2.5 pr-4 uppercase text-white/80">
                        {String(s.status).replace("_", " ")}
                      </td>
                      <td className="py-2.5 pr-4 font-bold text-[#34A853]">
                        {rev?.total_score !== undefined ? `${rev.total_score}/100` : "—"}
                      </td>
                      <td className="py-2.5 text-right">
                        <a
                          href={`/admin/reviews/${s.id}`}
                          className="font-bold text-[#4285F4] hover:underline"
                        >
                          Open Review →
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Phase 5: Certificate & Download Tracking */}
      <div className="border border-white/10 bg-[#0F131D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Certificate &amp; Download Activity
            </h2>
            <p className="text-xs text-white/60">
              Official certificate reference, issuance status, and intern download tracking.
            </p>
          </div>
          <Link
            href="/admin/certificates"
            className="border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-white hover:border-[#4285F4]"
          >
            Certificate Governance →
          </Link>
        </div>

        {!issuedCertificate ? (
          <p className="mt-4 text-xs text-white/55">
            No certificate issued yet. Eligibility status:{" "}
            <strong className="text-white">
              {eligibility?.eligible_for_completion ? "Eligible (Awaiting Issuance)" : "In Progress"}
            </strong>
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
            <div className="border border-white/10 bg-white/[0.02] p-3">
              <div className="text-white/50">Certificate Ref</div>
              <div className="mt-1 font-mono font-bold text-white">
                {issuedCertificate.certificate_reference || issuedCertificate.verification_id}
              </div>
            </div>
            <div className="border border-white/10 bg-white/[0.02] p-3">
              <div className="text-white/50">Status</div>
              <div className="mt-1 font-bold uppercase text-[#34A853]">
                {issuedCertificate.status}
              </div>
            </div>
            <div className="border border-white/10 bg-white/[0.02] p-3">
              <div className="text-white/50">Issue Date</div>
              <div className="mt-1 text-white">
                {issuedCertificate.issue_date ? String(issuedCertificate.issue_date).slice(0, 10) : "—"}
              </div>
            </div>
            <div className="border border-white/10 bg-white/[0.02] p-3">
              <div className="text-white/50">Intern Downloads</div>
              <div className="mt-1 font-bold text-[#4285F4]">
                {issuedCertificate.intern_download_count ?? 0}
              </div>
            </div>
            <div className="border border-white/10 bg-white/[0.02] p-3">
              <div className="text-white/50">First / Last DL</div>
              <div className="mt-1 text-[11px] text-white/80">
                {issuedCertificate.first_intern_download_at
                  ? String(issuedCertificate.first_intern_download_at).slice(0, 10)
                  : "—"}{" "}
                /{" "}
                {issuedCertificate.last_intern_download_at
                  ? String(issuedCertificate.last_intern_download_at).slice(0, 10)
                  : "—"}
              </div>
            </div>
            <div className="border border-white/10 bg-white/[0.02] p-3">
              <div className="text-white/50">Email Status</div>
              <div className="mt-1 text-white/85">{issuedCertificate.email_status || "pending"}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
