import { describe, it, expect, vi } from "vitest";
import crypto from "crypto";

vi.mock("server-only", () => ({}));

import { campaignApplySchema, computeCampaignFeePaise } from "@/validators/campaign";
import { generateApplicationReferenceId, generateCampaignToken } from "@/lib/ids";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/services/razorpay";

describe("Campaign Fee & Validation", () => {
  it("computes campaign fee accurately with flat and percent discounts", () => {
    expect(
      computeCampaignFeePaise({ program_fee_paise: 250000, discount_type: "none", discount_value: 0 })
    ).toBe(250000);
    expect(
      computeCampaignFeePaise({ program_fee_paise: 250000, discount_type: "flat", discount_value: 500 })
    ).toBe(200000);
    expect(
      computeCampaignFeePaise({ program_fee_paise: 200000, discount_type: "percent", discount_value: 25 })
    ).toBe(150000);
    expect(
      computeCampaignFeePaise({ program_fee_paise: 50000, discount_type: "flat", discount_value: 9999 })
    ).toBe(0);
  });

  it("generates unique application reference IDs and campaign tokens", () => {
    const ref = generateApplicationReferenceId();
    expect(ref).toMatch(/^APP-\d{2}-[A-F0-9]{6}$/);
    const t1 = generateCampaignToken();
    const t2 = generateCampaignToken();
    expect(t1.length).toBeGreaterThanOrEqual(16);
    expect(t1).not.toBe(t2);
  });

  it("validates campaign application schema", () => {
    const valid = campaignApplySchema.safeParse({
      full_name: "Aarav Mehta",
      email: "aarav@example.com",
      phone: "+91 9876543210",
      college: "National Institute of Tech",
      course: "B.Tech CSE",
      semester: "Sem 6",
      graduation_year: "2027",
      domain_id: "550e8400-e29b-41d4-a716-446655440000",
      technical_skills: "TypeScript, React, SQL",
      experience_level: "intermediate",
      linkedin_url: "",
      github_url: "https://github.com/aarav",
      motivation: "I want to build production web apps with mentor feedback.",
      consent_terms: true,
      consent_privacy: true,
    });
    expect(valid.success).toBe(true);
  });
});

describe("Razorpay Signature & Webhook Verification", () => {
  it("verifies authentic Razorpay payment signature and rejects forged signatures", () => {
    process.env.RAZORPAY_KEY_SECRET = "test_secret_12345";
    const orderId = "order_Test123";
    const paymentId = "pay_Test456";
    const expectedSig = crypto
      .createHmac("sha256", "test_secret_12345")
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: expectedSig,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: "0".repeat(expectedSig.length),
      })
    ).toBe(false);
  });

  it("verifies Razorpay webhook HMAC signatures", () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test_999";
    const body = JSON.stringify({ event: "payment.captured" });
    const sig = crypto.createHmac("sha256", "whsec_test_999").update(body).digest("hex");

    expect(verifyRazorpayWebhookSignature(body, sig)).toBe(true);
    expect(verifyRazorpayWebhookSignature(body, "f".repeat(sig.length))).toBe(false);
  });
});
