import { z } from "zod";

export const reviewSubmissionSchema = z.object({
  submission_id: z.string().uuid(),
  decision: z.enum(["approved", "revision_required", "rejected"]),
  feedback: z.string().trim().min(10, "Provide constructive feedback (min 10 chars)").max(3000),
  rubric_scores: z
    .array(
      z.object({
        criterion_key: z.string(),
        criterion_label: z.string(),
        max_points: z.number().int().positive(),
        awarded_points: z.number().int().min(0),
        comments: z.string().optional(),
      })
    )
    .min(1),
  override_passing_guard: z.boolean().default(false),
  override_reason: z.string().trim().max(500).optional(),
});

export const applicationReviewSchema = z.object({
  application_id: z.string().uuid(),
  decision: z.enum(["approved", "rejected", "under_review"]),
  reviewer_notes: z.string().trim().max(1000).optional(),
});

export const certificateActionSchema = z.object({
  action: z.enum(["issue", "correct", "reissue", "revoke"]),
  enrollment_id: z.string().uuid().optional(),
  certificate_id: z.string().uuid().optional(),
  student_full_name: z.string().trim().min(2).max(140).optional(),
  official_start_date: z.string().optional(),
  scheduled_end_date: z.string().optional(),
  actual_completion_date: z.string().optional(),
  signatory_name: z.string().trim().min(2).max(120).optional(),
  signatory_title: z.string().trim().min(2).max(120).optional(),
  reason: z.string().trim().min(5, "Documented reason is required for certificate actions").max(500).optional(),
});

export const adminInviteSchema = z.object({
  email: z.string().trim().email(),
  full_name: z.string().trim().min(2).max(120),
  role_id: z.string().uuid(),
});
