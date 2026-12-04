import { afterEach, describe, expect, it } from "vitest";
import {
  isPlaceholderEnvValue,
  validateEnvironmentConfiguration,
} from "@/lib/env-validation";

describe("Phase 7 environment validation & placeholder detection", () => {
  const snapshot = { ...process.env };

  afterEach(() => {
    process.env = { ...snapshot };
  });

  it("detects common placeholder strings without exposing secret values", () => {
    expect(isPlaceholderEnvValue("NEXT_PUBLIC_APP_URL")).toBe(true);
    expect(isPlaceholderEnvValue("YOUR_API_KEY")).toBe(true);
    expect(isPlaceholderEnvValue("YOUR_SUPABASE_URL")).toBe(true);
    expect(isPlaceholderEnvValue("https://triwillow.vercel.app")).toBe(false);
  });

  it("flags invalid or localhost production URLs as critical issues", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "valid-anon";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "valid-service";
    process.env.GMAIL_SMTP_USER = "ops@example.com";
    process.env.GMAIL_SMTP_PASSWORD = "app-password";

    const res = validateEnvironmentConfiguration();
    expect(res.criticalIssues.some((c) => c.includes("NEXT_PUBLIC_APP_URL"))).toBe(true);
  });

  it("passes critical checks when valid production HTTPS configuration is provided", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "https://triwillow.vercel.app";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "valid-anon";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "valid-service";
    process.env.GMAIL_SMTP_USER = "ops@example.com";
    process.env.GMAIL_SMTP_PASSWORD = "app-password";

    const res = validateEnvironmentConfiguration();
    expect(res.criticalIssues).toHaveLength(0);
  });
});
