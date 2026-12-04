import { describe, it, expect } from "vitest";
import { calculateProgramProgress, sanitizePlainHtml } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";
import { INITIAL_SERVICES } from "@/data/services-seed";
import { INITIAL_DOMAINS } from "@/data/domains-seed";
import { enquirySchema } from "@/validators/enquiry";
import { registerSchema } from "@/validators/auth";
import { certificateActionSchema, reviewSubmissionSchema } from "@/validators/admin";

describe("Program Progress Calculation", () => {
  it("computes exact percentage and caps at 100%", () => {
    expect(calculateProgramProgress(0, 5)).toBe(0);
    expect(calculateProgramProgress(3, 5)).toBe(60);
    expect(calculateProgramProgress(5, 5)).toBe(100);
    expect(calculateProgramProgress(8, 5)).toBe(100);
    expect(calculateProgramProgress(2, 0)).toBe(0);
  });
});

describe("Seed Catalog Integrity", () => {
  it("contains all 14 initial services", () => {
    expect(INITIAL_SERVICES).toHaveLength(14);
  });

  it("contains all 17 domains with exact project counts matching Phase 2 specification", () => {
    expect(INITIAL_DOMAINS).toHaveLength(17);

    const expectedCounts: Record<string, { total: number; required: number }> = {
      "full-stack-web-development": { total: 15, required: 5 },
      "frontend-development": { total: 15, required: 5 },
      "backend-development": { total: 12, required: 5 },
      "python-development": { total: 15, required: 5 },
      "java-development": { total: 12, required: 5 },
      "mobile-app-development": { total: 12, required: 5 },
      "artificial-intelligence": { total: 15, required: 5 },
      "machine-learning": { total: 15, required: 5 },
      "data-science": { total: 15, required: 5 },
      cybersecurity: { total: 10, required: 4 },
      "cloud-computing": { total: 12, required: 4 },
      devops: { total: 12, required: 4 },
      "ui-ux-design": { total: 12, required: 4 },
      "digital-marketing": { total: 10, required: 4 },
      "social-media-management": { total: 10, required: 4 },
      "video-editing": { total: 10, required: 4 },
      "ai-and-business-automation": { total: 15, required: 5 },
    };

    for (const dom of INITIAL_DOMAINS) {
      const expected = expectedCounts[dom.slug];
      expect(expected).toBeDefined();
      expect(dom.projects.length).toBe(expected.total);
      expect(dom.required_projects_count).toBe(expected.required);
      expect(dom.projects.length).toBeGreaterThanOrEqual(dom.required_projects_count);
    }
  });
});

describe("Security & Validation", () => {
  it("strips dangerous script tags and event handlers from CMS HTML", () => {
    const dirty = `<p onclick="alert(1)">Hello</p><script>evil()</script><a href="javascript:void(0)">Link</a>`;
    const clean = sanitizePlainHtml(dirty);
    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
  });

  it("enforces rate limiting after max attempts", () => {
    const key = `test-key-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("blocks honeypot spam in enquiry schema", () => {
    const result = enquirySchema.safeParse({
      full_name: "Test Client",
      email: "client@example.com",
      phone: "+91 9876543210",
      service_name: "Website Development",
      project_description: "We need a fast company website with an enquiry system.",
      estimated_budget: "$1,000 – $3,000",
      expected_timeline: "Standard (1–2 months)",
      preferred_contact_method: "email",
      website_url_hp: "http://spam.example.com",
    });
    expect(result.success).toBe(false);
  });

  it("requires consent checkboxes and strong password on student registration", () => {
    const bad = registerSchema.safeParse({
      full_name: "Student Name",
      email: "student@example.com",
      phone: "9876543210",
      college: "ABC Institute",
      course: "B.Tech",
      academic_year: "3rd Year",
      country: "India",
      password: "weak",
      confirm_password: "weak",
      consent_terms: false,
      consent_privacy: true,
    });
    expect(bad.success).toBe(false);
  });

  it("validates rubric scores and certificate reason schemas", () => {
    const rev = reviewSubmissionSchema.safeParse({
      submission_id: "550e8400-e29b-41d4-a716-446655440000",
      decision: "approved",
      feedback: "Clean implementation with strong test coverage.",
      rubric_scores: [
        { criterion_key: "functionality", criterion_label: "Functionality", max_points: 35, awarded_points: 30 },
      ],
    });
    expect(rev.success).toBe(true);

    const certRevoke = certificateActionSchema.safeParse({
      action: "revoke",
      certificate_id: "550e8400-e29b-41d4-a716-446655440000",
      reason: "Confirmed plagiarism in final project.",
    });
    expect(certRevoke.success).toBe(true);
  });
});
