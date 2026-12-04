/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Send,
  ShieldAlert,
  RefreshCw,
  CreditCard,
  Calendar,
  Award,
  Layers,
  Clock,
  KeyRound,
  Archive,
  Ban,
} from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { formatDate } from "@/lib/utils";

interface DomainRow {
  id: string;
  name: string;
  accent_color: string;
  default_duration_days: number;
}

export function InternDetailClient({
  intern,
  domains,
  payments,
  domainHistory,
  activityLogs,
  enrollment,
  emailEvents,
  certificateDownloads,
  canManage,
}: {
  intern: Record<string, any>;
  domains: DomainRow[];
  payments: Record<string, any>[];
  domainHistory: Record<string, any>[];
  activityLogs: Record<string, any>[];
  enrollment: Record<string, any> | null;
  emailEvents: Record<string, any>[];
  certificateDownloads: Record<string, any>[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [busyAction, setBusyAction] = React.useState<string | null>(null);

  // Domain & Enrollment inline editors
  const [selectedDomainId, setSelectedDomainId] = React.useState<string>(
    intern.assigned_domain_id ?? ""
  );
  const [domainReason, setDomainReason] = React.useState("");
  const [durationDays, setDurationDays] = React.useState<number>(
    intern.program_duration_days ?? 30
  );
  const [startDate, setStartDate] = React.useState<string>(
    String(intern.official_start_date ?? "").slice(0, 10)
  );
  const [endDate, setEndDate] = React.useState<string>(
    String(intern.scheduled_end_date ?? "").slice(0, 10)
  );
  const [batchName, setBatchName] = React.useState<string>(intern.batch_name ?? "");
  const [enrollmentReason, setEnrollmentReason] = React.useState("");

  // Payment editor
  const [paymentStatus, setPaymentStatus] = React.useState<string>(
    intern.payment_status ?? "pending"
  );
  const [paymentAmount, setPaymentAmount] = React.useState<string>(
    String(intern.payment_amount ?? 0)
  );
  const [paymentMethod, setPaymentMethod] = React.useState<string>(
    intern.payment_method ?? "upi"
  );
  const [paymentRef, setPaymentRef] = React.useState<string>(
    intern.payment_reference_id ?? ""
  );
  const [paymentReason, setPaymentReason] = React.useState("");

  // Basic Info editor
  const [fullName, setFullName] = React.useState<string>(intern.full_name ?? "");
  const [phone, setPhone] = React.useState<string>(intern.phone ?? "");
  const [college, setCollege] = React.useState<string>(intern.college_university ?? "");
  const [course, setCourse] = React.useState<string>(intern.course_degree ?? "");
  const [semester, setSemester] = React.useState<string>(intern.semester_year ?? "");
  const [adminNotes, setAdminNotes] = React.useState<string>(intern.admin_notes ?? "");

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = React.useState<{
    action: "suspend" | "reactivate" | "revoke" | "archive";
    title: string;
    promptLabel: string;
  } | null>(null);
  const [modalReason, setModalReason] = React.useState("");

  const runAction = async (
    action: string,
    payload: Record<string, unknown>,
    successMsg?: string
  ) => {
    setBusyAction(action);
    try {
      const res = await fetch(`/api/admin/authorized-interns/${intern.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Action failed.");
        return;
      }

      if (action === "send_invite" || action === "resend_invite" || action === "reset_password") {
        if (data.emailResult?.status === "sent") {
          toast.success(successMsg || "Email sent successfully.");
        } else {
          toast.warning(
            `Record updated, but email delivery returned "${data.invitationStatus || data.emailResult?.status}". Check SMTP credentials.`
          );
        }
      } else {
        toast.success(successMsg || "Updated successfully.");
      }

      setConfirmModal(null);
      setModalReason("");
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const domObj = Array.isArray(intern.domain) ? intern.domain[0] : intern.domain;
  const domainName = (domObj as { name?: string } | null)?.name ?? "Unassigned";
  const domainColor = (domObj as { accent_color?: string } | null)?.accent_color ?? "#4285F4";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href="/admin/interns"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4285F4] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Authorized Interns
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-extrabold text-white">
              {intern.full_name}
            </h1>
            <span className="border border-[#4285F4]/40 bg-[#4285F4]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#60A5FA]">
              {intern.intern_id ?? "PENDING-ID"}
            </span>
            <span
              className="px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider"
              style={{ backgroundColor: `${domainColor}22`, color: domainColor }}
            >
              {domainName}
            </span>
          </div>
          <p className="mt-1 text-sm text-white/60">
            {intern.email} • Status:{" "}
            <strong className="uppercase text-white">
              {String(intern.authorization_status).replace("_", " ")}
            </strong>{" "}
            • Payment:{" "}
            <strong className="uppercase text-white">
              {String(intern.payment_status).replace("_", " ")}
            </strong>{" "}
            • Invite:{" "}
            <strong className="uppercase text-white">
              {String(intern.invitation_status).replace("_", " ")}
            </strong>
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2">
            {["draft", "pending_payment"].includes(intern.authorization_status) && (
              <TriwiilowButton
                type="button"
                variant="secondary"
                size="compact"
                tone="dark"
                disabled={Boolean(busyAction)}
                onClick={() => runAction("approve", {}, "Candidate approved.")}
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#34A853]" /> Approve
              </TriwiilowButton>
            )}

            <TriwiilowButton
              type="button"
              variant="primary"
              size="compact"
              arrow="right"
              disabled={Boolean(busyAction)}
              onClick={() =>
                runAction(
                  intern.invitation_sent_at ? "resend_invite" : "send_invite",
                  {},
                  "Activation link sent to intern email."
                )
              }
            >
              <Send className="h-3.5 w-3.5" />
              {intern.invitation_sent_at ? "Resend Activation Invite" : "Send Activation Invite"}
            </TriwiilowButton>

            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={() =>
                runAction("reset_password", {}, "Password reset link issued.")
              }
              className="inline-flex h-10 items-center gap-1.5 border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#FBBC05]" /> Password Reset
            </button>
          </div>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Account & Profile Information */}
          <GeometricCard accentColor="#4285F4" surface="dark" cut={18} interactive={false}>
            <div className="space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  Candidate & Academic Profile
                </h2>
                <span className="text-xs text-white/45">
                  Created {formatDate(intern.created_at)}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Full Name
                  </label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={!canManage}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Phone
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={!canManage}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    College / University
                  </label>
                  <input
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    disabled={!canManage}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                      Course
                    </label>
                    <input
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      disabled={!canManage}
                      className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                      Semester
                    </label>
                    <input
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      disabled={!canManage}
                      className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Admin Notes
                  </label>
                  <textarea
                    rows={2}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    disabled={!canManage}
                    className="w-full border border-white/15 bg-[#0B0E14] p-2.5 text-sm text-white"
                  />
                </div>
              </div>

              {canManage && (
                <div className="flex justify-end">
                  <TriwiilowButton
                    type="button"
                    variant="secondary"
                    size="compact"
                    tone="dark"
                    disabled={Boolean(busyAction)}
                    onClick={() =>
                      runAction(
                        "update_details",
                        {
                          full_name: fullName,
                          phone,
                          college_university: college,
                          course_degree: course,
                          semester_year: semester,
                          admin_notes: adminNotes,
                        },
                        "Candidate profile saved."
                      )
                    }
                  >
                    Save Profile Changes
                  </TriwiilowButton>
                </div>
              )}
            </div>
          </GeometricCard>

          {/* Domain & Enrollment Timeline Controls */}
          <GeometricCard accentColor="#34A853" surface="dark" cut={18} interactive={false}>
            <div className="space-y-5 p-6">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#34A853]" />
                <h2 className="font-display text-base font-bold text-white">
                  Enrollment Schedule & Domain Assignment
                </h2>
              </div>

              <div className="grid gap-4 border-b border-white/10 pb-5 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Assigned Domain
                  </label>
                  <select
                    value={selectedDomainId}
                    onChange={(e) => setSelectedDomainId(e.target.value)}
                    disabled={!canManage}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white"
                  >
                    {domains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Reason for Change
                  </label>
                  <input
                    value={domainReason}
                    onChange={(e) => setDomainReason(e.target.value)}
                    placeholder="Optional audit note"
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-xs text-white"
                  />
                </div>
                {canManage && selectedDomainId !== intern.assigned_domain_id && (
                  <div className="sm:col-span-3">
                    <TriwiilowButton
                      type="button"
                      variant="primary"
                      size="compact"
                      onClick={() =>
                        runAction(
                          "change_domain",
                          { assigned_domain_id: selectedDomainId, reason: domainReason },
                          "Domain reassigned and logged."
                        )
                      }
                    >
                      Confirm Domain Change
                    </TriwiilowButton>
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Duration (Days)
                  </label>
                  <input
                    type="number"
                    min={7}
                    max={365}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value) || 30)}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Scheduled End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Batch
                  </label>
                  <input
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    value={enrollmentReason}
                    onChange={(e) => setEnrollmentReason(e.target.value)}
                    placeholder="Reason for extension or date correction..."
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-xs text-white"
                  />
                </div>
                {canManage && (
                  <TriwiilowButton
                    type="button"
                    variant="outline"
                    size="compact"
                    tone="dark"
                    onClick={() =>
                      runAction(
                        "update_enrollment",
                        {
                          program_duration_days: durationDays,
                          official_start_date: startDate,
                          scheduled_end_date: endDate,
                          batch_name: batchName,
                          reason: enrollmentReason,
                        },
                        "Enrollment schedule updated."
                      )
                    }
                  >
                    Update Dates
                  </TriwiilowButton>
                )}
              </div>

              {domainHistory.length > 0 && (
                <div className="border-t border-white/10 pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-white/55">
                    Domain Change History
                  </p>
                  <div className="mt-2 space-y-2">
                    {domainHistory.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between border border-white/10 bg-[#0B0E14] px-3 py-2 text-xs"
                      >
                        <span className="text-white/80">
                          {h.previous_domain?.name ?? "None"} →{" "}
                          <strong className="text-white">{h.new_domain?.name}</strong>
                          {h.reason ? ` (${h.reason})` : ""}
                        </span>
                        <span className="text-white/45">{formatDate(h.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </GeometricCard>

          {/* Phase 2 Modules Architecture Scaffold */}
          <div className="grid gap-4 sm:grid-cols-2">
            <GeometricCard accentColor="#4285F4" surface="dark" cut={16} interactive={false}>
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-[#4285F4]" />
                    <h3 className="font-display text-sm font-bold text-white">
                      Projects & Progress
                    </h3>
                  </div>
                  <span className="border border-[#4285F4]/35 bg-[#4285F4]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#60A5FA]">
                    Phase 2
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/55">
                  Enrollment status:{" "}
                  <strong className="text-white">
                    {enrollment?.status ?? intern.authorization_status}
                  </strong>
                  . Detailed project submissions & mentor review workflows unlock in Phase 2.
                </p>
              </div>
            </GeometricCard>

            <GeometricCard accentColor="#FBBC05" surface="dark" cut={16} interactive={false}>
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#FBBC05]" />
                    <h3 className="font-display text-sm font-bold text-white">
                      Certificates & Downloads
                    </h3>
                  </div>
                  <span className="border border-[#FBBC05]/35 bg-[#FBBC05]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FDE68A]">
                    {certificateDownloads.length} events
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-white/55">
                  Download attempts (`requested` → `served` / `failed`) are logged server-side via{" "}
                  <code>/api/intern/certificates/[id]/download</code>.
                </p>
              </div>
            </GeometricCard>
          </div>

          {/* Chronological Activity Timeline */}
          <GeometricCard accentColor="#EA4335" surface="dark" cut={18} interactive={false}>
            <div className="p-6">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#EA4335]" />
                <h2 className="font-display text-base font-bold text-white">
                  Chronological Intern Activity Timeline
                </h2>
              </div>
              <div className="mt-4 space-y-3">
                {activityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="border-l-2 border-[#4285F4] bg-[#0B0E14] px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white">{log.title}</p>
                      <span className="text-[11px] text-white/45">
                        {formatDate(log.created_at)} • {log.actor_type}
                      </span>
                    </div>
                    {log.description && (
                      <p className="mt-1 text-xs text-white/65">{log.description}</p>
                    )}
                  </div>
                ))}
                {activityLogs.length === 0 && (
                  <p className="text-xs text-white/45">No activity events recorded yet.</p>
                )}
              </div>
            </div>
          </GeometricCard>
        </div>

        {/* Right Column: Payment, Access Governance, Email Logs */}
        <div className="space-y-6">
          {/* Payment Verification Card */}
          <GeometricCard accentColor="#FBBC05" surface="dark" cut={18} interactive={false}>
            <div className="space-y-3 p-6">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#FBBC05]" />
                <h2 className="font-display text-base font-bold text-white">
                  Payment Verification
                </h2>
              </div>

              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                disabled={!canManage}
                className="h-9 w-full border border-white/15 bg-[#0B0E14] px-3 text-xs text-white"
              >
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="waived">Fee Waived</option>
                <option value="not_required">Not Required</option>
                <option value="refunded">Refunded</option>
              </select>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Amount"
                  className="h-9 border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
                />
                <input
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  placeholder="Method"
                  className="h-9 border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
                />
              </div>

              <input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="Transaction / UTR Reference"
                className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
              />
              <input
                value={paymentReason}
                onChange={(e) => setPaymentReason(e.target.value)}
                placeholder="Verification note..."
                className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
              />

              {canManage && (
                <TriwiilowButton
                  type="button"
                  variant="secondary"
                  size="compact"
                  fullWidth
                  tone="dark"
                  onClick={() =>
                    runAction(
                      "verify_payment",
                      {
                        payment_status: paymentStatus,
                        payment_amount: Number(paymentAmount) || 0,
                        payment_method: paymentMethod,
                        payment_reference_id: paymentRef,
                        reason: paymentReason,
                      },
                      "Payment verification saved."
                    )
                  }
                >
                  Save Payment Status
                </TriwiilowButton>
              )}

              {payments.length > 0 && (
                <div className="space-y-1.5 border-t border-white/10 pt-3">
                  <p className="text-[11px] font-bold uppercase text-white/50">
                    Recorded Payment Entries ({payments.length})
                  </p>
                  {payments.slice(0, 4).map((p) => (
                    <div key={p.id} className="bg-[#0B0E14] px-2.5 py-2 text-[11px] text-white/70">
                      <span className="font-semibold uppercase text-white">
                        {p.payment_status}
                      </span>{" "}
                      • {p.currency} {p.amount}
                      {p.payment_reference_id ? ` • ${p.payment_reference_id}` : ""}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </GeometricCard>

          {/* Portal Access Controls */}
          {canManage && (
            <GeometricCard accentColor="#EA4335" surface="dark" cut={18} interactive={false}>
              <div className="space-y-2.5 p-6">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/80">
                  <ShieldAlert className="h-4 w-4 text-[#EA4335]" />
                  Access Lifecycle Governance
                </div>
                <p className="text-xs text-white/55">
                  First Login:{" "}
                  {intern.first_login_at ? formatDate(intern.first_login_at) : "Never"}
                  <br />
                  Last Login:{" "}
                  {intern.last_login_at ? formatDate(intern.last_login_at) : "Never"}
                </p>

                {["suspended", "revoked", "archived"].includes(intern.authorization_status) ? (
                  <TriwiilowButton
                    type="button"
                    variant="secondary"
                    size="compact"
                    fullWidth
                    tone="dark"
                    onClick={() =>
                      setConfirmModal({
                        action: "reactivate",
                        title: "Reactivate Intern Account",
                        promptLabel: "Reason for reactivation",
                      })
                    }
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#34A853]" /> Reactivate Portal Access
                  </TriwiilowButton>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmModal({
                        action: "suspend",
                        title: "Suspend Intern Access",
                        promptLabel: "Document reason for suspension",
                      })
                    }
                    className="flex h-10 w-full items-center justify-center gap-2 border border-[#FBBC05]/40 bg-[#FBBC05]/10 text-xs font-semibold text-[#FDE68A] hover:bg-[#FBBC05]/20"
                  >
                    <Ban className="h-3.5 w-3.5" /> Suspend Portal Access
                  </button>
                )}

                {intern.authorization_status !== "revoked" && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmModal({
                        action: "revoke",
                        title: "Revoke Intern Access Permanently",
                        promptLabel: "Reason for revoking authorization",
                      })
                    }
                    className="flex h-10 w-full items-center justify-center gap-2 border border-[#EA4335]/40 bg-[#EA4335]/10 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EA4335]/20"
                  >
                    Revoke Access
                  </button>
                )}

                {intern.authorization_status !== "archived" && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmModal({
                        action: "archive",
                        title: "Archive Intern Record",
                        promptLabel: "Archival reason",
                      })
                    }
                    className="flex h-10 w-full items-center justify-center gap-2 border border-white/15 bg-white/5 text-xs font-semibold text-white/75 hover:bg-white/10"
                  >
                    <Archive className="h-3.5 w-3.5" /> Archive Record
                  </button>
                )}
              </div>
            </GeometricCard>
          )}

          {/* Email Events */}
          <GeometricCard accentColor="#4285F4" surface="dark" cut={18} interactive={false}>
            <div className="p-6">
              <h3 className="font-display text-sm font-bold text-white">
                Transactional Email History
              </h3>
              <div className="mt-3 space-y-2">
                {emailEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="border border-white/10 bg-[#0B0E14] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{ev.template_name}</span>
                      <span className="uppercase text-[#60A5FA]">{ev.status}</span>
                    </div>
                    {ev.last_error && (
                      <p className="mt-1 text-[11px] text-[#FCA5A5]">{ev.last_error}</p>
                    )}
                  </div>
                ))}
                {emailEvents.length === 0 && (
                  <p className="text-xs text-white/45">No invitation emails dispatched yet.</p>
                )}
              </div>
            </div>
          </GeometricCard>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md border border-white/15 bg-[#11151D] p-6">
            <h3 className="font-display text-lg font-bold text-white">{confirmModal.title}</h3>
            <p className="mt-1 text-xs text-white/60">
              {confirmModal.promptLabel} (recorded in immutable audit logs):
            </p>
            <textarea
              rows={3}
              value={modalReason}
              onChange={(e) => setModalReason(e.target.value)}
              placeholder="Enter documented administrative reason..."
              className="mt-3 w-full border border-white/15 bg-[#0B0E14] p-3 text-sm text-white"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="h-9 border border-white/15 px-4 text-xs font-semibold text-white/75 hover:text-white"
              >
                Cancel
              </button>
              <TriwiilowButton
                type="button"
                variant="primary"
                size="compact"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  runAction(
                    confirmModal.action,
                    { reason: modalReason || `${confirmModal.action} action confirmed` },
                    `Account ${confirmModal.action} completed.`
                  )
                }
              >
                Confirm Action
              </TriwiilowButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
