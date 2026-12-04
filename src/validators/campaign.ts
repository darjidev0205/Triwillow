import { z } from "zod";

export const campaignApplySchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: z.string().trim().min(7, "Mobile number is required").max(24),
  college: z.string().trim().min(2, "College or university is required").max(180),
  course: z.string().trim().min(2, "Course / degree is required").max(140),
  semester: z.string().trim().min(1, "Semester / year is required").max(60),
  graduation_year: z.string().trim().min(4, "Graduation year is required").max(10),
  domain_id: z.string().uuid("Select a valid internship domain"),
  technical_skills: z.string().trim().min(2, "List at least one skill").max(400),
  experience_level: z.enum(["beginner", "intermediate", "advanced"]),
  linkedin_url: z.string().trim().url("Enter a valid LinkedIn URL").optional().or(z.literal("")),
  github_url: z.string().trim().url("Enter a valid GitHub URL").optional().or(z.literal("")),
  motivation: z.string().trim().min(20, "Share why you want to join (min 20 characters)").max(2000),
  consent_terms: z.literal(true, { message: "You must accept the program & refund terms" }),
  consent_privacy: z.literal(true, { message: "You must accept the privacy policy" }),
});

export type CampaignApplyValues = z.infer<typeof campaignApplySchema>;

export function computeCampaignFeePaise(campaign: {
  program_fee_paise: number;
  discount_type: string;
  discount_value: number;
}): number {
  const base = Math.max(0, campaign.program_fee_paise);
  if (campaign.discount_type === "flat") {
    return Math.max(0, base - campaign.discount_value * 100);
  }
  if (campaign.discount_type === "percent") {
    const pct = Math.min(100, Math.max(0, campaign.discount_value));
    return Math.round(base * (1 - pct / 100));
  }
  return base;
}
