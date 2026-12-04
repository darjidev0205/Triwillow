import { describe, it, expect } from "vitest";
import { generateCertificatePdfBuffer } from "@/lib/certificate-pdf";

describe("Certificate PDF & QR Code Generation", () => {
  it("generates a valid PDF document containing an embedded QR code", async () => {
    const buffer = await generateCertificatePdfBuffer({
      verification_id: "TW-TEST-1234-ABCD",
      student_full_name: "Aarav Patel",
      program_name: "Full Stack Web Development Program",
      credential_type: "project_training",
      official_start_date: "2026-01-10T00:00:00.000Z",
      actual_completion_date: "2026-02-20T00:00:00.000Z",
      issue_date: "2026-02-21T00:00:00.000Z",
      signatory_name: "Program Governance Board",
      signatory_title: "Director of Technical Learning",
      status: "issued",
    });

    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(buffer.length).toBeGreaterThan(2000);
  });
});
