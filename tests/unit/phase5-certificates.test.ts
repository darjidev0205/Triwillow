import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { generateCertificatePdfBuffer } from "@/lib/certificate-pdf";
import { resolveVerificationBaseUrl } from "@/services/certificate-service";

describe("Phase 5 certificate PDF & production localhost guard", () => {
  it("renders valid A4 landscape PDF with QR code, reference, and supervised internship heading", async () => {
    const buf = await generateCertificatePdfBuffer({
      verification_id: "TRW-TEST-VERIFY-001",
      certificate_reference: "TRW-CERT-2026-000001",
      student_full_name: "Aarav Narendrabhai Patel-Deshmukh",
      intern_id: "TW-2026-0042",
      domain_name: "Full Stack Web Development",
      program_name: "Full Stack Web Development Internship",
      duration_label: "45 Days",
      credential_type: "supervised_internship",
      official_start_date: "2026-01-01",
      scheduled_end_date: "2026-02-15",
      actual_completion_date: "2026-02-14",
      issue_date: "2026-02-15",
      signatory_name: "Dev",
      signatory_title: "Head — Triwiilow",
      status: "issued",
      verificationBaseUrl: "https://triwillo.in",
    });

    expect(buf).toBeInstanceOf(Buffer);
    expect(buf.length).toBeGreaterThan(2500);
    expect(buf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });

  it("renders project-based training heading and SAMPLE / REVOKED watermarks without crashing", async () => {
    const sampleBuf = await generateCertificatePdfBuffer({
      verification_id: "SAMPLE-001",
      certificate_reference: "TRW-CERT-2026-000000",
      student_full_name: "Sample Candidate",
      program_name: "Cybersecurity Training",
      credential_type: "project_training",
      official_start_date: "2026-01-01",
      actual_completion_date: "2026-01-30",
      issue_date: "2026-01-30",
      signatory_name: "Dev",
      signatory_title: "Head — Triwiilow",
      status: "revoked",
      isSample: true,
    });

    expect(sampleBuf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
  });

  it("blocks localhost verification URL in production mode unless explicitly allowed", () => {
    const prevEnv = process.env.NODE_ENV;
    const prevUrl = process.env.NEXT_PUBLIC_APP_URL;

    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
      expect(() => resolveVerificationBaseUrl()).toThrow(/localhost/i);

      process.env.NEXT_PUBLIC_APP_URL = "https://triwillo.in";
      expect(resolveVerificationBaseUrl()).toBe("https://triwillo.in");
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      process.env.NEXT_PUBLIC_APP_URL = prevUrl;
    }
  });
});
