import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";

export type OtpChannel = "email" | "sms";
export type OtpPurpose = "register" | "login" | "apply";

const CHALLENGE_COOKIE = "tw_otp_challenge";
const VERIFIED_COOKIE = "tw_otp_verified";
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const VERIFIED_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;

const ephemeralDevSecret = crypto.randomBytes(32).toString("hex");

function getSecret(): string {
  const configured = process.env.APP_ENCRYPTION_SECRET;
  if (configured && !configured.includes("replace-with-a-secure")) {
    return configured;
  }
  return ephemeralDevSecret;
}

export function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(target: string, purpose: OtpPurpose, code: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${target.toLowerCase()}:${purpose}:${code}`)
    .digest("hex");
}

function signPayload(payloadObj: Record<string, unknown>): string {
  const json = Buffer.from(JSON.stringify(payloadObj), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(json).digest("base64url");
  return `${json}.${sig}`;
}

function verifySignedPayload<T extends Record<string, unknown>>(token: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [json, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", getSecret()).update(json).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(json, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

interface ChallengeTokenPayload extends Record<string, unknown> {
  target: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
  otpHash: string;
  attempts: number;
  exp: number;
}

interface VerifiedProofPayload extends Record<string, unknown> {
  target: string;
  purpose: OtpPurpose;
  exp: number;
}

export async function issueOtpChallengeCookie(params: {
  target: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
  code: string;
}) {
  const store = await cookies();
  const payload: ChallengeTokenPayload = {
    target: params.target.toLowerCase(),
    channel: params.channel,
    purpose: params.purpose,
    otpHash: hashOtpCode(params.target, params.purpose, params.code),
    attempts: 0,
    exp: Date.now() + OTP_TTL_MS,
  };

  store.set(CHALLENGE_COOKIE, signPayload(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(OTP_TTL_MS / 1000),
  });
}

export async function verifyOtpChallengeCookie(params: {
  target: string;
  purpose: OtpPurpose;
  code: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const store = await cookies();
  const raw = store.get(CHALLENGE_COOKIE)?.value;
  if (!raw) {
    return { ok: false, error: "OTP session expired or not found. Please request a new code." };
  }

  const data = verifySignedPayload<ChallengeTokenPayload>(raw);
  if (!data) {
    return { ok: false, error: "Invalid OTP challenge token." };
  }

  if (data.exp < Date.now()) {
    store.delete(CHALLENGE_COOKIE);
    return { ok: false, error: "OTP has expired. Please request a new 6-digit code." };
  }

  if (data.target !== params.target.toLowerCase() || data.purpose !== params.purpose) {
    return { ok: false, error: "OTP challenge does not match this email address." };
  }

  if (data.attempts >= MAX_ATTEMPTS) {
    store.delete(CHALLENGE_COOKIE);
    return { ok: false, error: "Too many failed attempts. Please request a new OTP." };
  }

  const candidateHash = hashOtpCode(params.target, params.purpose, params.code.trim());
  const a = Buffer.from(candidateHash);
  const b = Buffer.from(data.otpHash);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    const updated: ChallengeTokenPayload = { ...data, attempts: data.attempts + 1 };
    store.set(CHALLENGE_COOKIE, signPayload(updated), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.max(1, Math.floor((data.exp - Date.now()) / 1000)),
    });
    return {
      ok: false,
      error: `Incorrect OTP code. ${MAX_ATTEMPTS - updated.attempts} attempt(s) remaining.`,
    };
  }

  // Clear challenge & issue verified proof cookie
  store.delete(CHALLENGE_COOKIE);
  const proof: VerifiedProofPayload = {
    target: params.target.toLowerCase(),
    purpose: params.purpose,
    exp: Date.now() + VERIFIED_TTL_MS,
  };
  store.set(VERIFIED_COOKIE, signPayload(proof), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(VERIFIED_TTL_MS / 1000),
  });

  return { ok: true };
}

export async function consumeVerifiedOtpProof(target: string, purpose: OtpPurpose): Promise<boolean> {
  const store = await cookies();
  const raw = store.get(VERIFIED_COOKIE)?.value;
  if (!raw) return false;
  const data = verifySignedPayload<VerifiedProofPayload>(raw);
  if (!data) return false;
  if (data.exp < Date.now()) return false;
  if (data.target !== target.toLowerCase() || data.purpose !== purpose) return false;
  store.delete(VERIFIED_COOKIE);
  return true;
}
