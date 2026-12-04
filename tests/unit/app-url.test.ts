import { afterEach, describe, expect, it } from "vitest";
import {
  assertNoLocalhostInProductionEmail,
  getCanonicalAppUrl,
  getInternPortalBaseUrl,
} from "@/lib/app-url";

describe("Canonical application URL resolution (local dev & Vercel production)", () => {
  const snapshot = { ...process.env };

  afterEach(() => {
    process.env = { ...snapshot };
  });

  it("uses localhost:3000 in local development when no env URL is set", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.VERCEL_URL;

    expect(getCanonicalAppUrl()).toBe("http://localhost:3000");
    expect(getInternPortalBaseUrl()).toBe("http://localhost:3000");
  });

  it("uses https://triwillow.vercel.app in production and ignores stale localhost env vars when VERCEL_PROJECT_PRODUCTION_URL is present", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.NEXT_PUBLIC_INTERN_URL = "http://localhost:3000";
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "triwillow.vercel.app";

    expect(getCanonicalAppUrl()).toBe("https://triwillow.vercel.app");
    expect(getInternPortalBaseUrl()).toBe("https://triwillow.vercel.app");
  });

  it("throws in production when only localhost or non-HTTPS URLs are configured", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.VERCEL = "1";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.VERCEL_URL;

    expect(() => getCanonicalAppUrl()).toThrow(/localhost/i);

    process.env.NEXT_PUBLIC_APP_URL = "http://triwillow.vercel.app";
    expect(() => getCanonicalAppUrl()).toThrow(/HTTPS/i);
  });

  it("blocks outbound production emails containing localhost URLs", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    expect(() =>
      assertNoLocalhostInProductionEmail(
        '<a href="http://localhost:3000/intern/activate?token=abc">Activate</a>'
      )
    ).toThrow(/Blocked outbound production email/i);

    expect(() =>
      assertNoLocalhostInProductionEmail(
        '<a href="https://triwillow.vercel.app/intern/activate?token=abc">Activate</a>'
      )
    ).not.toThrow();
  });
});
