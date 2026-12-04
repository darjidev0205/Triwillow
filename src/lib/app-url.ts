const LOCALHOST_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i;

export function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    process.env.VERCEL_ENV === "production"
  );
}

function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/intern\/login\/?$/i, "").replace(/\/+$/, "");
}

function isLocalhostUrl(url: string): boolean {
  return LOCALHOST_REGEX.test(url.trim());
}

/**
 * Resolves the canonical application base URL without trusting request Host/Origin headers.
 * - Uses NEXT_PUBLIC_APP_URL, then VERCEL_PROJECT_PRODUCTION_URL, then VERCEL_URL.
 * - Falls back to http://localhost:3000 ONLY outside production.
 * - In production, requires HTTPS and rejects localhost/127.0.0.1.
 */
export function getCanonicalAppUrl(options?: { allowLocalhostInProd?: boolean }): string {
  const isProd = isProductionRuntime() && !options?.allowLocalhostInProd;

  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/^https?:\/\//i, "")}`
      : undefined,
    process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL.replace(/^https?:\/\//i, "")}`
      : undefined,
  ].filter((v): v is string => Boolean(v && v.trim()));

  let resolved = "";
  for (const candidate of candidates) {
    const norm = normalizeBaseUrl(candidate);
    if (isProd && isLocalhostUrl(norm)) {
      continue;
    }
    resolved = norm;
    break;
  }

  if (!resolved) {
    if (isProd) {
      throw new Error(
        "Production configuration error: NEXT_PUBLIC_APP_URL (HTTPS) is missing or set to localhost."
      );
    }
    return "http://localhost:3000";
  }

  if (isProd) {
    if (isLocalhostUrl(resolved)) {
      throw new Error("Production URL cannot point to localhost or 127.0.0.1.");
    }
    if (!resolved.startsWith("https://")) {
      throw new Error(`Production URL must use HTTPS (received: ${resolved}).`);
    }
  }

  return resolved;
}

/**
 * Resolves the canonical Intern Portal base URL for activation, password reset,
 * and portal login links. Never trusts request headers or localhost in production.
 */
export function getInternPortalBaseUrl(options?: { allowLocalhostInProd?: boolean }): string {
  const isProd = isProductionRuntime() && !options?.allowLocalhostInProd;
  const portalOverride = process.env.INTERN_PORTAL_URL || process.env.NEXT_PUBLIC_INTERN_URL;

  if (portalOverride && portalOverride.trim()) {
    const norm = normalizeBaseUrl(portalOverride);
    if (!isProd || (!isLocalhostUrl(norm) && norm.startsWith("https://"))) {
      return norm;
    }
  }

  return getCanonicalAppUrl(options);
}

/**
 * Validates that outbound production emails do not contain localhost/127.0.0.1 URLs.
 */
export function assertNoLocalhostInProductionEmail(content: string): void {
  if (!isProductionRuntime()) return;
  if (/https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(content)) {
    throw new Error(
      "Blocked outbound production email containing a localhost URL. Configure NEXT_PUBLIC_APP_URL to your HTTPS domain."
    );
  }
}
