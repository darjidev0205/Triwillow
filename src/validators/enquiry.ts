import { z } from "zod";

export const enquirySchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  company_name: z.string().trim().max(120).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(24),
  service_name: z.string().trim().min(2, "Please select a service").max(150),
  project_description: z
    .string()
    .trim()
    .min(20, "Please describe your requirements (at least 20 characters)")
    .max(3000),
  estimated_budget: z.string().trim().min(2, "Select an estimated budget").max(100),
  expected_timeline: z.string().trim().min(2, "Select a delivery timeline").max(100),
  preferred_contact_method: z.enum(["email", "phone", "whatsapp", "video_call"]),
  // Honeypot anti-spam field — must remain empty
  website_url_hp: z.string().max(0, "Invalid submission").optional().or(z.literal("")),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;
