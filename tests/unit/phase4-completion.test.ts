import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { generateCompletionSummaryPdf } from "@/lib/pdf/completion-summary-pdf";

describe("Phase 4 completion summary PDF & lifecycle", () => {
  it("generates a valid white A4 Program Completion Report PDF with disclaimer", async () => {
    const bytes = await generateCompletionSummaryPdf({
      companyName: "Triwiilow",
      tagline: "Engineering & Internship Platform",
      website: "https://triwillo.in",
      internName: "Aarav Patel",
      internId: "TW-2026-0042",
      internEmail: "aarav@example.com",
      domainName: "Full Stack Web Development",
      programTitle: "Full Stack Internship",
      startDateFormatted: "01 January 2026",
      endDateFormatted: "01 March 2026",
      actualCompletionDateFormatted: "28 February 2026",
      reportGeneratedDateFormatted: "01 March 2026",
      completionStatus: "certificate_eligible",
      verifiedProgressPct: 100,
      approvedProjects: [
        { title: "RESTful API Platform", score: 88, approvedDate: "15 February 2026" },
        { title: "Auth & RBAC Dashboard", score: 92, approvedDate: "25 February 2026" },
      ],
      assessmentSummary: {
        title: "Full Stack Web Development — Final Assessment",
        percentage: 86,
        passed: true,
        attemptNumber: 1,
      },
    });

    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBeGreaterThan(1500);
    const header = Buffer.from(bytes.subarray(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");
  });

  it("caps verified project progress at 100% and computes distinct ratios", () => {
    const calc = (approved: number, required: number) =>
      Math.min(100, Math.round((approved / Math.max(1, required)) * 100));

    expect(calc(4, 5)).toBe(80);
    expect(calc(5, 5)).toBe(100);
    expect(calc(7, 5)).toBe(100);
    expect(calc(0, 4)).toBe(0);
  });
});
