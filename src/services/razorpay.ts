import "server-only";
import crypto from "crypto";

export function isRazorpayConfigured(): boolean {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  return Boolean(
    id &&
      secret &&
      !id.includes("your_key_id") &&
      !secret.includes("your_razorpay_key_secret")
  );
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || !isRazorpayConfigured()) {
    throw new Error("Razorpay credentials are not configured on the server.");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: params.currency || "INR",
      receipt: params.receipt,
      notes: params.notes || {},
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || "Failed to create Razorpay order.");
  }

  return data as {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
    status: string;
  };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.razorpaySignature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret || webhookSecret.includes("your_razorpay_webhook_secret")) return false;
  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function initiateRazorpayRefund(params: {
  paymentId: string;
  amountPaise: number;
  notes?: Record<string, string>;
}) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || !isRazorpayConfigured()) {
    throw new Error("Razorpay credentials are not configured.");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1/payments/${params.paymentId}/refund`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      notes: params.notes || {},
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || "Razorpay refund request failed.");
  }

  return data as { id: string; status: string; amount: number };
}


export function isPaymentsEnabled(): boolean {
  return process.env.PAYMENTS_ENABLED === "true" && isRazorpayConfigured();
}

export async function createRazorpayPaymentLink(params: {
  amountPaise: number;
  currency?: string;
  description: string;
  referenceId: string;
  customerName: string;
  customerEmail: string;
  customerContact?: string | null;
  callbackUrl?: string;
  expireByUnix?: number;
  notes?: Record<string, string>;
}) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || !isRazorpayConfigured()) {
    throw new Error("Razorpay credentials are not configured on the server.");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/payment_links", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: params.currency || "INR",
      description: params.description,
      reference_id: params.referenceId,
      customer: {
        name: params.customerName,
        email: params.customerEmail,
        ...(params.customerContact ? { contact: params.customerContact } : {}),
      },
      notify: { sms: false, email: false },
      reminder_enable: false,
      ...(params.callbackUrl ? { callback_url: params.callbackUrl, callback_method: "get" } : {}),
      ...(params.expireByUnix ? { expire_by: params.expireByUnix } : {}),
      notes: params.notes || {},
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || "Failed to create Razorpay payment link.");
  }

  return data as {
    id: string;
    short_url: string;
    amount: number;
    currency: string;
    status: string;
    reference_id: string;
  };
}

export async function fetchRazorpayPayment(paymentId: string) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret || !isRazorpayConfigured()) {
    throw new Error("Razorpay credentials are not configured.");
  }
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description || "Failed to fetch Razorpay payment.");
  }
  return data as {
    id: string;
    amount: number;
    currency: string;
    status: string;
    fee?: number;
    order_id?: string;
    method?: string;
  };
}
