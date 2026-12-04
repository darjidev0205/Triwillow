import { z } from "zod";

export const AUTHORIZATION_STATUSES = [
  "draft",
  "pending_payment",
  "approved",
  "invited",
  "active",
  "suspended",
  "revoked",
  "archived",
] as const;

export const PAYMENT_STATUSES = [
  "not_required",
  "pending",
  "verified",
  "refunded",
  "waived",
] as const;

export function normalizeInternEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function computeScheduledEndDate(
  officialStartDate: string | Date,
  durationDays: number
): string {
  const start =
    typeof officialStartDate === "string"
      ? new Date(`${officialStartDate.slice(0, 10)}T00:00:00.000Z`)
      : new Date(officialStartDate);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + durationDays * 24 * 60 * 60 * 1000);
  return end.toISOString().slice(0, 10);
}

/**
 * Enforces business rule: if payment is required, an intern cannot be approved
 * or invited until payment_status is verified or waived.
 */
export function canApproveAuthorizedIntern(input: {
  payment_required: boolean;
  payment_status: string;
}): { allowed: boolean; reason?: string } {
  if (!input.payment_required) {
    return { allowed: true };
  }
  if (input.payment_status === "verified" || input.payment_status === "waived") {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason:
      "Payment verification is required before approving or inviting this candidate (mark payment Verified or Fee Waived first).",
  };
}

export const createAuthorizedInternSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(140),
  email: z.string().trim().email("Enter a valid email address").max(160),
  assigned_domain_id: z.string().uuid("Select a valid internship domain"),
  program_duration_days: z.coerce
    .number()
    .int()
    .min(7, "Duration must be at least 7 days")
    .max(365, "Duration cannot exceed 365 days"),
  official_start_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format for start date"),
  scheduled_end_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  college_university: z.string().trim().max(180).optional().or(z.literal("")),
  course_degree: z.string().trim().max(140).optional().or(z.literal("")),
  semester_year: z.string().trim().max(60).optional().or(z.literal("")),
  google_form_reference_id: z.string().trim().max(120).optional().or(z.literal("")),
  batch_name: z.string().trim().max(80).optional().or(z.literal("")),
  admin_notes: z.string().trim().max(2000).optional().or(z.literal("")),
  payment_required: z.boolean().default(true),
  payment_status: z.enum(PAYMENT_STATUSES).default("pending"),
  payment_amount: z.coerce.number().min(0).max(1000000).default(0),
  payment_currency: z.string().trim().min(3).max(6).default("INR"),
  payment_method: z.string().trim().max(60).optional().or(z.literal("")),
  payment_reference_id: z.string().trim().max(120).optional().or(z.literal("")),
  payment_date: z.string().trim().optional().or(z.literal("")),
  payment_notes: z.string().trim().max(500).optional().or(z.literal("")),
  submission_mode: z
    .enum(["save_draft", "approve", "approve_and_invite"])
    .default("save_draft"),
});

export const patchAuthorizedInternSchema = z.object({
  action: z.enum([
    "update_details",
    "verify_payment",
    "approve",
    "send_invite",
    "resend_invite",
    "change_domain",
    "update_enrollment",
    "suspend",
    "reactivate",
    "revoke",
    "archive",
    "reset_password",
  ]),
  full_name: z.string().trim().min(2).max(140).optional(),
  email: z.string().trim().email().max(160).optional(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  college_university: z.string().trim().max(180).optional().or(z.literal("")),
  course_degree: z.string().trim().max(140).optional().or(z.literal("")),
  semester_year: z.string().trim().max(60).optional().or(z.literal("")),
  google_form_reference_id: z.string().trim().max(120).optional().or(z.literal("")),
  batch_name: z.string().trim().max(80).optional().or(z.literal("")),
  admin_notes: z.string().trim().max(2000).optional().or(z.literal("")),
  // Payment
  payment_required: z.boolean().optional(),
  payment_status: z.enum(PAYMENT_STATUSES).optional(),
  payment_amount: z.coerce.number().min(0).max(1000000).optional(),
  payment_currency: z.string().trim().min(3).max(6).optional(),
  payment_method: z.string().trim().max(60).optional().or(z.literal("")),
  payment_reference_id: z.string().trim().max(120).optional().or(z.literal("")),
  payment_date: z.string().trim().optional().or(z.literal("")),
  payment_notes: z.string().trim().max(500).optional().or(z.literal("")),
  // Domain / Enrollment
  assigned_domain_id: z.string().uuid().optional(),
  program_duration_days: z.coerce.number().int().min(7).max(365).optional(),
  official_start_date: z.string().trim().optional(),
  scheduled_end_date: z.string().trim().optional(),
  enrollment_status: z
    .enum([
      "not_started",
      "pending_activation",
      "active",
      "paused",
      "completed",
      "expired",
      "withdrawn",
      "suspended",
      "terminated",
    ])
    .optional(),
  reason: z.string().trim().max(500).optional(),
});

export const internEmailLoginSchema = z.object({
  email: z.string().trim().min(3, "Enter your registered email address").max(160),
  password: z.string().min(1, "Password is required"),
  remember_me: z.boolean().optional().default(true),
});

export const internActivateVerifySchema = z.object({
  token: z.string().trim().min(16, "Invalid or incomplete activation link"),
});

export const internActivateCompleteSchema = z
  .object({
    token: z.string().trim().min(16),
    email: z.string().trim().email("Enter your authorized email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter")
      .regex(/[0-9]/, "Password must include at least one number"),
    confirm_password: z.string(),
  })
  .refine((v) => v.password === v.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });
