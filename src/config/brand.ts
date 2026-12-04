export interface BrandPillar {
  key: "creativity" | "technology" | "growth" | "innovation";
  label: string;
  color: string;
  description: string;
}

import { isProductionRuntime } from "@/lib/app-url";

function resolveSafePublicUrl(envVar: string | undefined, fallback: string): string {
  const val = envVar?.trim();
  if (!val) return fallback;
  if (isProductionRuntime() && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(val)) {
    return fallback;
  }
  return val.replace(/\/+$/, "");
}

const prodDomainFallback = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//i, "")}`
  : "https://triwillow.vercel.app";

export const brandConfig = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "Triwiilow",
  legalName: process.env.NEXT_PUBLIC_BRAND_LEGAL_NAME || "Triwiilow Technologies",
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || "Build. Learn. Create. Grow.",
  domain: resolveSafePublicUrl(process.env.NEXT_PUBLIC_APP_URL, prodDomainFallback),
  urls: {
    public: resolveSafePublicUrl(process.env.NEXT_PUBLIC_APP_URL, prodDomainFallback),
    apply: resolveSafePublicUrl(process.env.NEXT_PUBLIC_APPLY_URL, `${prodDomainFallback}/apply`),
    intern: resolveSafePublicUrl(process.env.NEXT_PUBLIC_INTERN_URL, prodDomainFallback),
    admin: resolveSafePublicUrl(process.env.NEXT_PUBLIC_ADMIN_URL, prodDomainFallback),
  },
  description:
    "We transform ambitious ideas into powerful digital solutions through technology, creativity and intelligent automation. From modern websites to AI-powered workflows, we help businesses build, scale and succeed.",
  heroHeadline: "Building Digital Experiences. Powering Digital Growth.",
  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@triwiilow.in",
    supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@triwiilow.in",
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "",
    location: process.env.NEXT_PUBLIC_CONTACT_LOCATION || "Remote-First • Global Delivery",
  },
  socials: {
    github: process.env.NEXT_PUBLIC_SOCIAL_GITHUB || "",
    linkedin: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN || "",
    instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM || "",
    youtube: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE || "",
    x: process.env.NEXT_PUBLIC_SOCIAL_X || "",
  },
  colors: {
    red: "#EA4335",
    blue: "#4285F4",
    green: "#34A853",
    yellow: "#FBBC05",
    bgPrimary: "#FFFFFF",
    bgSecondary: "#F8F9FA",
    textPrimary: "#171717",
    textSecondary: "#666666",
    border: "#E5E7EB",
    darkBg: "#0B0D12",
    darkSurface: "#111827",
    darkCard: "#1F2937",
    darkBorder: "#1E293B",
  },
  pillars: [
    {
      key: "creativity",
      label: "Creativity",
      color: "#EA4335",
      description: "Design systems, storytelling, UGC production, and visual craft.",
    },
    {
      key: "technology",
      label: "Technology",
      color: "#4285F4",
      description: "Modern web engineering, cloud architecture, and scalable software.",
    },
    {
      key: "growth",
      label: "Growth",
      color: "#34A853",
      description: "Measurable conversion performance and reliable digital scale.",
    },
    {
      key: "innovation",
      label: "Innovation",
      color: "#FBBC05",
      description: "AI agents, workflow automation, and forward-looking solutions.",
    },
  ] satisfies BrandPillar[],
  certificate: {
    defaultSignatoryName: process.env.NEXT_PUBLIC_DEFAULT_SIGNATORY_NAME || "Director of Programs",
    defaultSignatoryTitle: process.env.NEXT_PUBLIC_DEFAULT_SIGNATORY_TITLE || "Program Governance",
    templateVersion: "v1.0",
  },
} as const;

export type BrandConfig = typeof brandConfig;
