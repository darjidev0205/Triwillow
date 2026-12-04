"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Upload } from "lucide-react";
import { enquirySchema, type EnquiryFormValues } from "@/validators/enquiry";
import { TriwiilowButton } from "@/components/ui/triwiilow-button";
import { Input, Textarea, Label } from "@/components/ui/input";

interface EnquiryFormProps {
  services: { id: string; title: string; slug: string }[];
  defaultService?: string;
}

const BUDGET_OPTIONS = [
  "Under $1,000 / ₹75,000",
  "$1,000 – $3,000 / ₹75K – ₹2.5L",
  "$3,000 – $8,000 / ₹2.5L – ₹6.5L",
  "$8,000+ / ₹6.5L+",
  "Need guidance / Custom quotation",
];

const TIMELINE_OPTIONS = [
  "Urgent (2–3 weeks)",
  "Standard (1–2 months)",
  "Flexible (2–3+ months)",
  "Ongoing retainer",
];

export function EnquiryForm({ services, defaultService }: EnquiryFormProps) {
  const [attachment, setAttachment] = React.useState<File | null>(null);
  const [referenceId, setReferenceId] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      full_name: "",
      company_name: "",
      email: "",
      phone: "",
      service_name: defaultService || services[0]?.title || "Website Development",
      project_description: "",
      estimated_budget: BUDGET_OPTIONS[1],
      expected_timeline: TIMELINE_OPTIONS[1],
      preferred_contact_method: "email",
      website_url_hp: "",
    },
  });

  const onSubmit = async (values: EnquiryFormValues) => {
    try {
      const formData = new FormData();
      Object.entries(values).forEach(([key, val]) => {
        if (val !== undefined && val !== null) formData.append(key, String(val));
      });
      if (attachment) {
        formData.append("attachment", attachment);
      }

      const res = await fetch("/api/enquiries", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Unable to submit enquiry.");
        return;
      }

      setReferenceId(data.referenceId);
      toast.success(`Enquiry received! Reference: ${data.referenceId}`);
      reset();
      setAttachment(null);
    } catch {
      toast.error("Network error while sending enquiry. Please try again.");
    }
  };

  if (referenceId) {
    return (
      <div className="rounded-2xl border border-[#34A853]/30 bg-[#34A853]/5 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#34A853]" />
        <h3 className="mt-4 font-display text-xl font-bold text-[#171717]">
          Enquiry Submitted Successfully
        </h3>
        <p className="mt-2 text-sm text-[#666666]">
          Your quotation request has been logged securely. Keep your reference ID for follow-up:
        </p>
        <div className="mt-4 inline-block rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 font-mono text-base font-bold text-[#171717]">
          {referenceId}
        </div>
        <div className="mt-6 flex justify-center">
          <TriwiilowButton variant="outline" size="md" onClick={() => setReferenceId(null)} arrow="none">
            Submit Another Enquiry
          </TriwiilowButton>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {/* Anti-spam honeypot */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        {...register("website_url_hp")}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="full_name">Full Name *</Label>
          <Input id="full_name" placeholder="Aarav Sharma" {...register("full_name")} />
          {errors.full_name && (
            <p className="text-xs text-[#EA4335]">{errors.full_name.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="company_name">Company / Organization</Label>
          <Input id="company_name" placeholder="Optional" {...register("company_name")} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="email">Work Email *</Label>
          <Input id="email" type="email" placeholder="you@company.com" {...register("email")} />
          {errors.email && <p className="text-xs text-[#EA4335]">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone / WhatsApp *</Label>
          <Input id="phone" type="tel" placeholder="+91 98765 43210" {...register("phone")} />
          {errors.phone && <p className="text-xs text-[#EA4335]">{errors.phone.message}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="service_name">Selected Service *</Label>
          <select
            id="service_name"
            className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
            {...register("service_name")}
          >
            {services.map((s) => (
              <option key={s.slug} value={s.title}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="preferred_contact_method">Preferred Contact Method *</Label>
          <select
            id="preferred_contact_method"
            className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
            {...register("preferred_contact_method")}
          >
            <option value="email">Email</option>
            <option value="phone">Phone Call</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="video_call">Video Consultation</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="estimated_budget">Estimated Budget *</Label>
          <select
            id="estimated_budget"
            className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
            {...register("estimated_budget")}
          >
            {BUDGET_OPTIONS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="expected_timeline">Expected Delivery Timeline *</Label>
          <select
            id="expected_timeline"
            className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#171717] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4285F4]"
            {...register("expected_timeline")}
          >
            {TIMELINE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="project_description">Project Requirements *</Label>
        <Textarea
          id="project_description"
          rows={4}
          placeholder="Tell us about your business goals, target users, core features, or challenges..."
          {...register("project_description")}
        />
        {errors.project_description && (
          <p className="text-xs text-[#EA4335]">{errors.project_description.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="attachment">Optional Brief / RFP Attachment (PDF, PNG, JPG, DOCX — max 5MB)</Label>
        <label
          htmlFor="attachment"
          className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-[#E5E7EB] bg-[#F8F9FA] px-4 py-3 text-sm text-[#666666] hover:border-[#4285F4]"
        >
          <span className="flex items-center gap-2 truncate">
            <Upload className="h-4 w-4 shrink-0 text-[#4285F4]" />
            {attachment ? attachment.name : "Choose a specification or brief document (optional)"}
          </span>
          {attachment && (
            <span className="text-xs font-medium text-[#171717]">
              {(attachment.size / 1024).toFixed(0)} KB
            </span>
          )}
          <input
            id="attachment"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.docx"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              if (file && file.size > 5 * 1024 * 1024) {
                toast.error("Attachment must be 5 MB or smaller.");
                return;
              }
              setAttachment(file);
            }}
          />
        </label>
      </div>

      <TriwiilowButton
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={isSubmitting}
        arrow={isSubmitting ? "none" : "right"}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Submitting Request...
          </>
        ) : (
          "Request Quotation & Consultation"
        )}
      </TriwiilowButton>
    </form>
  );
}
