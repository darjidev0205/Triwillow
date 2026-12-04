"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import { GeometricCard } from "@/components/ui/geometric-primitives";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";

interface DomainOption {
  id: string;
  name: string;
  default_duration_days: number;
  accent_color: string;
}

const DURATION_PRESETS = [15, 30, 45, 60, 90];

export function AuthorizeInternForm({ domains }: { domains: DomainOption[] }) {
  const router = useRouter();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [college, setCollege] = React.useState("");
  const [course, setCourse] = React.useState("");
  const [semester, setSemester] = React.useState("");
  const [domainId, setDomainId] = React.useState(domains[0]?.id ?? "");
  const [durationDays, setDurationDays] = React.useState<number>(
    domains[0]?.default_duration_days ?? 30
  );
  const [startDate, setStartDate] = React.useState(todayStr);
  const [batchName, setBatchName] = React.useState("");
  const [googleFormRef, setGoogleFormRef] = React.useState("");
  const [adminNotes, setAdminNotes] = React.useState("");

  const [paymentRequired, setPaymentRequired] = React.useState(true);
  const [paymentStatus, setPaymentStatus] = React.useState<
    "not_required" | "pending" | "verified" | "refunded" | "waived"
  >("pending");
  const [paymentAmount, setPaymentAmount] = React.useState("0");
  const [paymentCurrency, setPaymentCurrency] = React.useState("INR");
  const [paymentMethod, setPaymentMethod] = React.useState("upi");
  const [paymentRef, setPaymentRef] = React.useState("");
  const [paymentDate, setPaymentDate] = React.useState(todayStr);
  const [paymentNotes, setPaymentNotes] = React.useState("");

  const [busyMode, setBusyMode] = React.useState<string | null>(null);

  const computedEndDate = React.useMemo(() => {
    if (!startDate || !durationDays) return "";
    const d = new Date(`${startDate}T00:00:00.000Z`);
    if (Number.isNaN(d.getTime())) return "";
    return new Date(d.getTime() + durationDays * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
  }, [startDate, durationDays]);

  const paymentVerifiedForApproval =
    !paymentRequired || paymentStatus === "verified" || paymentStatus === "waived";

  const handleDomainChange = (nextId: string) => {
    setDomainId(nextId);
    const found = domains.find((d) => d.id === nextId);
    if (found?.default_duration_days) {
      setDurationDays(found.default_duration_days);
    }
  };

  const submitForm = async (mode: "save_draft" | "approve" | "approve_and_invite") => {
    if (mode !== "save_draft" && !paymentVerifiedForApproval) {
      toast.error(
        "Verify payment (Verified or Fee Waived) before approving or inviting this intern."
      );
      return;
    }

    setBusyMode(mode);
    try {
      const res = await fetch("/api/admin/authorized-interns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          college_university: college,
          course_degree: course,
          semester_year: semester,
          assigned_domain_id: domainId,
          program_duration_days: durationDays,
          official_start_date: startDate,
          scheduled_end_date: computedEndDate || undefined,
          batch_name: batchName,
          google_form_reference_id: googleFormRef,
          admin_notes: adminNotes,
          payment_required: paymentRequired,
          payment_status: paymentRequired ? paymentStatus : "not_required",
          payment_amount: Number(paymentAmount) || 0,
          payment_currency: paymentCurrency,
          payment_method: paymentMethod,
          payment_reference_id: paymentRef,
          payment_date: paymentDate,
          payment_notes: paymentNotes,
          submission_mode: mode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not create candidate record.");
        return;
      }

      if (mode === "approve_and_invite") {
        const emailStatus = data.invite?.emailResult?.status;
        if (emailStatus === "sent") {
          toast.success(`Authorized ${data.intern.intern_id} and dispatched welcome invite.`);
        } else {
          toast.warning(
            `Created & approved ${data.intern.intern_id}, but invite email status is "${emailStatus ?? "unconfigured"}".`
          );
        }
      } else {
        toast.success(`Saved authorized candidate ${data.intern.intern_id}.`);
      }

      router.push(`/admin/interns/${data.intern.id}`);
      router.refresh();
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/admin/interns"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4285F4] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Authorized Interns
          </Link>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-white">
            Authorize New Intern
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Enter verified Google Form candidate details manually. Submitting external forms never auto-grants portal access.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Candidate Info */}
          <GeometricCard accentColor="#4285F4" surface="dark" cut={18} interactive={false}>
            <div className="space-y-4 p-6">
              <h2 className="font-display text-base font-bold text-white">
                1. Candidate Information
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Full Name *
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Aarav Patel"
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Authorized Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Phone Number
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Google Form Reference ID
                  </label>
                  <input
                    value={googleFormRef}
                    onChange={(e) => setGoogleFormRef(e.target.value)}
                    placeholder="Optional external submission ref"
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    College / University
                  </label>
                  <input
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="Optional institution"
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                      Course / Degree
                    </label>
                    <input
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      placeholder="B.Tech CS"
                      className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                      Semester / Year
                    </label>
                    <input
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      placeholder="6th Sem"
                      className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#4285F4] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </GeometricCard>

          {/* Domain & Schedule */}
          <GeometricCard accentColor="#34A853" surface="dark" cut={18} interactive={false}>
            <div className="space-y-4 p-6">
              <h2 className="font-display text-base font-bold text-white">
                2. Assigned Domain & Internship Timeline
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Assigned Internship Domain *
                  </label>
                  <select
                    value={domainId}
                    onChange={(e) => handleDomainChange(e.target.value)}
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white focus:border-[#34A853] focus:outline-none"
                  >
                    {domains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} (Default {d.default_duration_days} Days)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Duration (Days) *
                  </label>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDurationDays(preset)}
                        className={`border px-2.5 py-1 text-xs font-semibold transition ${
                          durationDays === preset
                            ? "border-[#34A853] bg-[#34A853]/20 text-[#34A853]"
                            : "border-white/15 bg-[#0B0E14] text-white/65 hover:text-white"
                        }`}
                      >
                        {preset}d
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={7}
                    max={365}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value) || 30)}
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white focus:border-[#34A853] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Cohort / Batch Label
                  </label>
                  <input
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    placeholder="e.g., Dec-2026-Batch-A"
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#34A853] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Official Start Date *
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white focus:border-[#34A853] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Calculated End Date
                  </label>
                  <input
                    type="date"
                    readOnly
                    value={computedEndDate}
                    className="h-10 w-full border border-white/10 bg-[#080B10] px-3 text-sm text-white/75 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                    Internal Admin Notes
                  </label>
                  <textarea
                    rows={3}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Verification remarks, college recommendation notes, etc."
                    className="w-full border border-white/15 bg-[#0B0E14] p-3 text-sm text-white placeholder:text-white/35 focus:border-[#34A853] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </GeometricCard>
        </div>

        {/* Right Column: Payment Verification & Authorization Controls */}
        <div className="space-y-6">
          <GeometricCard accentColor="#FBBC05" surface="dark" cut={18} interactive={false}>
            <div className="space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-white">
                  3. Payment Verification
                </h2>
                <label className="flex items-center gap-2 text-xs text-white/75">
                  <input
                    type="checkbox"
                    checked={paymentRequired}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setPaymentRequired(next);
                      if (!next) setPaymentStatus("not_required");
                      else if (paymentStatus === "not_required") setPaymentStatus("pending");
                    }}
                  />
                  Required
                </label>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-white/70">
                  Payment Status
                </label>
                <select
                  value={paymentRequired ? paymentStatus : "not_required"}
                  disabled={!paymentRequired}
                  onChange={(e) =>
                    setPaymentStatus(
                      e.target.value as
                        | "not_required"
                        | "pending"
                        | "verified"
                        | "refunded"
                        | "waived"
                    )
                  }
                  className="h-10 w-full border border-white/15 bg-[#0B0E14] px-3 text-sm text-white disabled:opacity-50"
                >
                  <option value="pending">Pending Verification</option>
                  <option value="verified">Verified</option>
                  <option value="waived">Fee Waived</option>
                  <option value="refunded">Refunded</option>
                  <option value="not_required">Not Required</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Amount
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                    Currency
                  </label>
                  <input
                    value={paymentCurrency}
                    onChange={(e) => setPaymentCurrency(e.target.value.toUpperCase())}
                    className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
                >
                  <option value="upi">UPI / QR</option>
                  <option value="bank_transfer">Bank Transfer / NEFT</option>
                  <option value="razorpay_manual">Razorpay Payment Link</option>
                  <option value="waived">Scholarship / Fee Waived</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                  Transaction / Reference ID
                </label>
                <input
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="UTR / Txn reference"
                  className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-sm text-white placeholder:text-white/30"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-white/60">
                  Verification Note
                </label>
                <input
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Screenshot verified, receipt #..."
                  className="h-9 w-full border border-white/15 bg-[#0B0E14] px-2.5 text-xs text-white placeholder:text-white/30"
                />
              </div>

              {!paymentVerifiedForApproval && (
                <div className="flex items-start gap-2 border border-[#FBBC05]/40 bg-[#FBBC05]/10 p-3 text-xs text-[#FDE68A]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBC05]" />
                  <span>
                    Approval and portal invites remain locked until payment status is{" "}
                    <strong>Verified</strong> or <strong>Fee Waived</strong>.
                  </span>
                </div>
              )}
            </div>
          </GeometricCard>

          <GeometricCard accentColor="#EA4335" surface="dark" cut={18} interactive={false}>
            <div className="space-y-3 p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/75">
                <ShieldCheck className="h-4 w-4 text-[#EA4335]" />
                Provisioning Action
              </div>

              <TriwiilowButton
                type="button"
                variant="primary"
                size="md"
                fullWidth
                arrow="right"
                disabled={Boolean(busyMode) || !fullName || !email || !domainId || !paymentVerifiedForApproval}
                onClick={() => submitForm("approve_and_invite")}
              >
                {busyMode === "approve_and_invite" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Provisioning...
                  </>
                ) : (
                  "Approve & Send Activation Invite"
                )}
              </TriwiilowButton>

              <TriwiilowButton
                type="button"
                variant="secondary"
                size="md"
                fullWidth
                tone="dark"
                disabled={Boolean(busyMode) || !fullName || !email || !domainId || !paymentVerifiedForApproval}
                onClick={() => submitForm("approve")}
              >
                {busyMode === "approve" ? "Approving..." : "Approve Without Sending Email"}
              </TriwiilowButton>

              <TriwiilowButton
                type="button"
                variant="outline"
                size="md"
                fullWidth
                tone="dark"
                disabled={Boolean(busyMode) || !fullName || !email || !domainId}
                onClick={() => submitForm("save_draft")}
              >
                {busyMode === "save_draft" ? "Saving..." : "Save Candidate Record (Draft)"}
              </TriwiilowButton>
            </div>
          </GeometricCard>
        </div>
      </div>
    </div>
  );
}
