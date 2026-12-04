import { z } from "zod";

export const createApplicationSchema = z.object({
  program_id: z.string().uuid("Valid program ID is required"),
  motivation: z.string().trim().min(20, "Share a brief motivation (at least 20 characters)").max(1500),
  experience_level: z.enum(["beginner", "intermediate", "advanced"]),
  portfolio_link: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
});

export const createSubmissionSchema = z.object({
  enrollment_project_id: z.string().uuid("Valid project enrollment ID is required"),
  github_url: z.string().trim().url("Enter a valid GitHub repository URL").optional().or(z.literal("")),
  live_url: z.string().trim().url("Enter a valid live deployment URL").optional().or(z.literal("")),
  drive_url: z.string().trim().url("Enter a valid Drive URL").optional().or(z.literal("")),
  video_url: z.string().trim().url("Enter a valid video demo URL").optional().or(z.literal("")),
  description: z.string().trim().min(20, "Describe what you built and how to test it (min 20 chars)").max(4000),
  notes: z.string().trim().max(1500).optional().or(z.literal("")),
});

export const createTicketSchema = z.object({
  category: z.enum([
    "login_issue",
    "program_issue",
    "project_issue",
    "submission_issue",
    "certificate_issue",
    "technical_problem",
    "other",
  ]),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  subject: z.string().trim().min(5, "Subject must be at least 5 characters").max(160),
  message: z.string().trim().min(10, "Describe your issue in detail").max(4000),
});

export const ticketReplySchema = z.object({
  ticket_id: z.string().uuid(),
  message: z.string().trim().min(2, "Reply cannot be empty").max(4000),
});
