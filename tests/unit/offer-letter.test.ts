import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  formatOfferLetterDate,
  generateOfferLetterPdf,
} from "@/lib/pdf/offer-letter-pdf";
import {
  getActiveEmailProvider,
  sanitizeEmailProviderError,
} from "@/emails/send-email";

describe("Offer Letter PDF & Email Delivery", () => {
  it("generates a valid A4 PDF with candidate details and no passwords", async () => {
    const buf = await generateOfferLetterPdf({
      referenceNumber: "TRW/OL/2026/000001",
      issueDateFormatted: formatOfferLetterDate("2026-12-04"),
      programType: "supervised_internship",
      companyName: "Triwiilow",
      tagline: "Build. Learn. Create. Grow.",
      website: "https://triwillo.in",
      contactEmail: "hello@triwillo.in",
      candidateName: "Aaravindhanathan Venkataramanasubramanian",
      candidateEmail: "aarav@example.com",
      internId: "TRW-2026-0001",
      domainName: "Artificial Intelligence and Business Automation Engineering",
      programTitle: "Artificial Intelligence and Business Automation Program",
      durationDays: 30,
      startDateFormatted: formatOfferLetterDate("2026-12-04"),
      endDateFormatted: formatOfferLetterDate("2027-01-03"),
      programMode: "Remote / Online",
      batchName: "Winter 2026 Cohort",
      terms: [
        "Participants must complete the assigned program requirements within the prescribed duration.",
        "Payment or enrollment alone does not guarantee a completion certificate.",
      ],
      signatoryName: "Dev",
      signatoryDesignation: "Head — Triwiilow",
      signatureEnabled: false,
      sealEnabled: true,
    });

    expect(buf.slice(0, 5).toString("ascii")).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(2000);
    const rawStr = buf.toString("latin1");
    expect(rawStr).not.toContain("TempPass");
  });

  it("formats dates professionally as DD Month YYYY", () => {
    expect(formatOfferLetterDate("2026-12-04")).toBe("04 December 2026");
  });

  it("sanitizes email provider errors without leaking API keys", () => {
    expect(
      sanitizeEmailProviderError(
        "You can only send testing emails to your own email address (darjidev4350@gmail.com)."
      )
    ).toContain("sender domain is not verified");

    expect(
      sanitizeEmailProviderError("Error with key re_secret_1234567890abcdef")
    ).not.toContain("re_secret_1234567890abcdef");

    expect(
      sanitizeEmailProviderError("535-5.7.8 Username and Password not accepted.")
    ).toContain("Gmail SMTP authentication failed");
  });

  it("disables Resend and Brevo fallback when EMAIL_PROVIDER=gmail", () => {
    const prev = { ...process.env };
    process.env.EMAIL_PROVIDER = "gmail";
    process.env.RESEND_API_KEY = "re_test_key_123";
    process.env.GMAIL_SMTP_USER = "";
    process.env.GMAIL_SMTP_PASSWORD = "";
    expect(getActiveEmailProvider()).toBe("none");

    process.env.GMAIL_SMTP_USER = "test@gmail.com";
    process.env.GMAIL_SMTP_PASSWORD = "abcd efgh ijkl mnop";
    expect(getActiveEmailProvider()).toBe("gmail_smtp");
    process.env = prev;
  });
});
