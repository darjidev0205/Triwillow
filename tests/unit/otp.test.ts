import { describe, it, expect, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
    set: () => {},
    delete: () => {},
  }),
}));

import { generateSixDigitOtp, hashOtpCode } from "@/lib/otp";

describe("OTP Cryptographic Helpers", () => {
  it("generates a 6-digit numeric OTP string", () => {
    for (let i = 0; i < 20; i++) {
      const code = generateSixDigitOtp();
      expect(code).toMatch(/^\d{6}$/);
    }
  });

  it("hashes OTP deterministically per target and purpose", () => {
    const h1 = hashOtpCode("User@Example.com", "register", "482910");
    const h2 = hashOtpCode("user@example.com", "register", "482910");
    const h3 = hashOtpCode("user@example.com", "login", "482910");
    const h4 = hashOtpCode("user@example.com", "register", "482911");

    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toBe(h4);
  });
});
