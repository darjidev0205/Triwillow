import crypto from "crypto";

export function generateEnquiryReferenceId(): string {
  const year = new Date().getFullYear().toString().slice(-2);
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ENQ-${year}-${rand}`;
}

export function generateApplicationReferenceId(): string {
  const year = new Date().getFullYear().toString().slice(-2);
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `APP-${year}-${rand}`;
}

export function generateCampaignToken(): string {
  return crypto.randomBytes(12).toString("base64url");
}

export function generateVerificationId(): string {
  const bytes = crypto.randomBytes(8).toString("hex").toUpperCase();
  return `TW-${bytes.slice(0, 4)}-${bytes.slice(4, 8)}-${bytes.slice(8, 12)}`;
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}
