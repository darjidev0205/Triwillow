import crypto from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  inferDefaultMappings,
  parseCsvText,
  sanitizeCsvCell,
} from "@/services/phase6-sheets-csv-service";
import { verifyRazorpayWebhookSignature } from "@/services/razorpay";

describe("Phase 6 CSV parsing, formula safety & webhook signature", () => {
  it("parses UTF-8 quoted CSV rows with embedded commas and newlines", () => {
    const csv = [
      'Full Name,Email Address,Preferred Domain,Why do you want to join?',
      '"Aarav, Patel",aarav@example.com,Cybersecurity,"Build defensive skills, learn SIEM"',
      '"Diya Shah",diya@example.com,Full Stack Web Development,"Ship full stack apps"',
    ].join("\r\n");

    const { headers, rows } = parseCsvText(csv);
    expect(headers).toHaveLength(4);
    expect(rows).toHaveLength(2);
    expect(rows[0]["Full Name"]).toBe("Aarav, Patel");
    expect(rows[1]["Email Address"]).toBe("diya@example.com");

    const map = inferDefaultMappings(headers);
    expect(map["Full Name"]).toBe("candidate_name");
    expect(map["Email Address"]).toBe("candidate_email");
    expect(map["Preferred Domain"]).toBe("preferred_domain");
  });

  it("neutralizes CSV formula injection payloads", () => {
    expect(sanitizeCsvCell("=CMD|'/C calc'!A0")).toBe('"\'=CMD|\'/C calc\'!A0"');
    expect(sanitizeCsvCell("+1234")).toBe('"\'+1234"');
    expect(sanitizeCsvCell("@SUM(A1:A2)")).toBe('"\'@SUM(A1:A2)"');
    expect(sanitizeCsvCell("Normal Name")).toBe('"Normal Name"');
  });

  it("verifies Razorpay HMAC-SHA256 webhook signatures and rejects tampered payloads", () => {
    const prev = process.env.RAZORPAY_WEBHOOK_SECRET;
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret_123456";
    try {
      const body = JSON.stringify({ event: "payment.captured", created_at: 1700000000 });
      const validSig = crypto
        .createHmac("sha256", "test_webhook_secret_123456")
        .update(body)
        .digest("hex");

      expect(verifyRazorpayWebhookSignature(body, validSig)).toBe(true);
      expect(verifyRazorpayWebhookSignature(body, "invalid_signature_hex_0000")).toBe(false);
    } finally {
      process.env.RAZORPAY_WEBHOOK_SECRET = prev;
    }
  });
});
