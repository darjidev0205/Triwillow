import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, "Full name is required").max(120),
    email: z.string().trim().email("Enter a valid email address").max(160),
    phone: z.string().trim().min(7, "Phone number is required").max(24),
    college: z.string().trim().min(2, "College or university is required").max(180),
    course: z.string().trim().min(2, "Course / degree is required").max(140),
    academic_year: z.string().trim().min(1, "Academic year or semester is required").max(60),
    country: z.string().trim().min(2, "Country is required").max(100),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirm_password: z.string(),
    consent_terms: z.literal(true, {
      message: "You must accept the Terms and Conditions",
    }),
    consent_privacy: z.literal(true, {
      message: "You must accept the Privacy Policy",
    }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(24).optional().or(z.literal("")),
  college: z.string().trim().max(180).optional().or(z.literal("")),
  course: z.string().trim().max(140).optional().or(z.literal("")),
  academic_year: z.string().trim().max(60).optional().or(z.literal("")),
  country: z.string().trim().max(100).optional().or(z.literal("")),
  bio: z.string().trim().max(600).optional().or(z.literal("")),
  github_url: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
  linkedin_url: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
  portfolio_url: z.string().trim().url("Enter a valid URL").optional().or(z.literal("")),
  consent_certificate_public_name: z.boolean().optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
