"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle2, Loader2, ShieldCheck, Upload, ArrowLeft } from "lucide-react";
import { campaignApplySchema, type CampaignApplyValues } from "@/validators/campaign";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";

interface DomainOption {
  id: string;
  name: string;
}

export function CampaignApplyForm({
  campaignToken,
  campaignName,
  domains,
  refundPolicyText,
}: {
  campaignToken: string;
  campaignName: string;
  domains: DomainOption[];
  refundPolicyText: string;
}) {
  const [resumeFile, setResumeFile] = React.useState<File | null>(null);
  const [pendingValues, setPendingValues] = React.useState<CampaignApplyValues | null>(null);
  const [otpCode, setOtpCode] = React.useState("");
  const [sendingOtp, setSendingOtp] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [referenceId, setReferenceId] = React.useState<string | null>(null);
  const [cooldown, setCooldown] = React.useState(0);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CampaignApplyValues>({
    resolver: zodResolver(campaignApplySchema),
    defaultValues: {
      domain_id: domains[0]?.id ?? "",
      experience_level: "beginner",
      consent_terms: false as unknown as true,
      consent_privacy: false as unknown as true,
    },
  });

  const handleRequestOtp = async (values: CampaignApplyValues) => {
    setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "email",
          target: values.email,
          purpose: "apply",
          full_name: values.full_name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not send verification OTP.");
        return;
      }
      setPendingValues(values);
      setCooldown(45);
      toast.success(`6-digit OTP sent to ${values.email}`);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingValues) return;
    setSubmitting(true);

    try {
      const verifyRes = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pendingValues.email,
          purpose: "apply",
          code: otpCode.trim(),
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) {
        toast.error(verifyData.error || "Invalid OTP code.");
        return;
      }

      const fd = new FormData();
      Object.entries(pendingValues).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v));
      });
      if (resumeFile) fd.append("resume", resumeFile);

      const res = await fetch(`/api/campaigns/${encodeURIComponent(campaignToken)}/apply`, {
        method: "POST",
        body: fd,
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Application submission failed.");
        return;
      }

      setReferenceId(d.referenceId);
      toast.success(`Application submitted! Reference: ${d.referenceId}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (referenceId) {
    return (
      <div className="rounded-2xl border border-[#34A853]/30 bg-[#34A853]/5 p-8 text-center">
        <CheckCircle2 className="mx-auto h-11 w-11 text-[#34A853]" />
        <h2 className="mt-4 font-display text-2xl font-bold text-[#171717]">
          Application Submitted Successfully
        </h2>
        <p className="mt-2 text-sm text-[#666666]">
          Your application for <strong>{campaignName}</strong> has been verified and logged. Keep
          your reference ID:
        </p>
        <div className="mt-4 inline-block rounded-lg border border-[#E5E7EB] bg-white px-5 py-2.5 font-mono text-lg font-extrabold text-[#171717]">
          {referenceId}
        </div>
        <p className="mt-4 text-xs text-[#666666]">
          Your intern account is not active yet. If shortlisted and approved, you will receive next
          steps and payment/activation instructions via email.
        </p>
      </div>
    );
  }

  if (pendingValues) {
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={() => setPendingValues(null)}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#666666] hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Edit Application Details
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#34A853]">
          <ShieldCheck className="h-4 w-4" /> Step 2 of 2 • Email Verification
        </div>
        <h2 className="font-display text-xl font-bold text-[#171717]">
          Enter 6-Digit Email OTP
        </h2>
        <p className="text-sm text-[#666666]">
          We sent a verification code to <strong>{pendingValues.email}</strong>.
        </p>

        <form onSubmit={handleVerifyAndSubmit} className="space-y-4">
          <Input
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="123456"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="text-center font-mono text-xl font-bold tracking-[0.4em]"
          />
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            disabled={submitting || otpCode.length !== 6}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Submitting Application...
              </>
            ) : (
              "Verify OTP & Submit Application"
            )}
          </Button>
        </form>

        <div className="flex justify-between text-xs text-[#666666]">
          <span>Code expires in 10 minutes</span>
          <button
            type="button"
            disabled={cooldown > 0 || sendingOtp}
            onClick={() => handleRequestOtp(pendingValues)}
            className="font-semibold text-[#4285F4] disabled:opacity-50"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(handleRequestOtp)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="full_name">Full Name *</Label>
          <Input id="full_name" {...register("full_name")} />
          {errors.full_name && <p className="text-xs text-[#EA4335]">{errors.full_name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email Address (OTP Verified) *</Label>
          <Input id="email" type="email" {...register("email")} />
          {errors.email && <p className="text-xs text-[#EA4335]">{errors.email.message}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="phone">Mobile Number *</Label>
          <Input id="phone" {...register("phone")} />
          {errors.phone && <p className="text-xs text-[#EA4335]">{errors.phone.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="college">College / University *</Label>
          <Input id="college" {...register("college")} />
          {errors.college && <p className="text-xs text-[#EA4335]">{errors.college.message}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="course">Course / Degree *</Label>
          <Input id="course" placeholder="B.Tech CSE" {...register("course")} />
          {errors.course && <p className="text-xs text-[#EA4335]">{errors.course.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="semester">Semester / Year *</Label>
          <Input id="semester" placeholder="Sem 6" {...register("semester")} />
          {errors.semester && <p className="text-xs text-[#EA4335]">{errors.semester.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="graduation_year">Graduation Year *</Label>
          <Input id="graduation_year" placeholder="2027" {...register("graduation_year")} />
          {errors.graduation_year && (
            <p className="text-xs text-[#EA4335]">{errors.graduation_year.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="domain_id">Selected Domain *</Label>
          <select
            id="domain_id"
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
            {...register("domain_id")}
          >
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="experience_level">Experience Level *</Label>
          <select
            id="experience_level"
            className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm"
            {...register("experience_level")}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="technical_skills">Technical Skills (comma-separated) *</Label>
        <Input id="technical_skills" placeholder="React, TypeScript, Python, SQL" {...register("technical_skills")} />
        {errors.technical_skills && (
          <p className="text-xs text-[#EA4335]">{errors.technical_skills.message}</p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="linkedin_url">LinkedIn Profile (optional)</Label>
          <Input id="linkedin_url" type="url" placeholder="https://linkedin.com/in/..." {...register("linkedin_url")} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="github_url">GitHub Profile (optional)</Label>
          <Input id="github_url" type="url" placeholder="https://github.com/..." {...register("github_url")} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="resume">Resume Upload (PDF only, max 5MB)</Label>
        <label
          htmlFor="resume"
          className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-[#E5E7EB] bg-[#F8F9FA] px-4 py-3 text-xs text-[#666666]"
        >
          <span className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#4285F4]" />
            {resumeFile ? resumeFile.name : "Upload Resume PDF (optional)"}
          </span>
          <input
            id="resume"
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              if (f && f.size > 5 * 1024 * 1024) {
                toast.error("Resume must be 5 MB or smaller.");
                return;
              }
              setResumeFile(f);
            }}
          />
        </label>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="motivation">Why do you want to join? *</Label>
        <Textarea id="motivation" rows={4} {...register("motivation")} />
        {errors.motivation && <p className="text-xs text-[#EA4335]">{errors.motivation.message}</p>}
      </div>

      <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-4 text-xs text-[#374151]">
        <p className="font-semibold text-[#171717]">Refund & Cancellation Terms:</p>
        <p>{refundPolicyText}</p>
        <label className="flex items-start gap-2 pt-2 cursor-pointer">
          <input type="checkbox" className="mt-0.5 accent-[#EA4335]" {...register("consent_terms")} />
          <span>I accept the program guidelines, selection process, and refund terms.</span>
        </label>
        {errors.consent_terms && <p className="text-[#EA4335]">{errors.consent_terms.message}</p>}
        <label className="flex items-start gap-2 cursor-pointer">
          <input type="checkbox" className="mt-0.5 accent-[#EA4335]" {...register("consent_privacy")} />
          <span>I consent to processing my application and resume for evaluation.</span>
        </label>
        {errors.consent_privacy && <p className="text-[#EA4335]">{errors.consent_privacy.message}</p>}
      </div>

      <Button type="submit" variant="primary" size="lg" className="w-full" disabled={sendingOtp}>
        {sendingOtp ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Sending Email OTP...
          </>
        ) : (
          "Verify Email via OTP & Continue"
        )}
      </Button>
    </form>
  );
}
