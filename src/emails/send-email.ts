import "server-only";
import { Resend } from "resend";
import nodemailer from "nodemailer";
import { brandConfig } from "@/config/brand";
import { assertNoLocalhostInProductionEmail } from "@/lib/app-url";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export type EmailTemplateName =
  | "welcome"
  | "otp_verification"
  | "application_confirmation"
  | "application_approved"
  | "application_rejected"
  | "program_enrollment"
  | "submission_confirmation"
  | "project_feedback"
  | "deadline_reminder"
  | "certificate_issued"
  | "enquiry_confirmation"
  | "admin_invitation"
  | "support_ticket_update"
  | "intern_activation_welcome"
  | "intern_password_reset"
  | "admin_test_email"
  | "program_completed";

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

interface SendEmailParams {
  to: string;
  template: EmailTemplateName;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  from?: string;
  attachments?: EmailAttachment[];
  idempotencyKey?: string;
  payload?: Record<string, unknown>;
}

export interface EmailDispatchResult {
  status:
    | "sent"
    | "accepted_by_provider"
    | "failed"
    | "skipped_unconfigured"
    | "skipped_test_env"
    | "duplicate_prevented";
  provider?: "gmail_smtp" | "brevo_http" | "brevo_smtp" | "resend";
  messageId?: string;
  error?: string;
}

export function isGmailSmtpConfigured(): boolean {
  const user = process.env.GMAIL_SMTP_USER?.trim();
  const pass = process.env.GMAIL_SMTP_PASSWORD?.replace(/\s+/g, "");
  return Boolean(
    user &&
      pass &&
      !user.includes("your-gmail") &&
      !pass.includes("your-16-char")
  );
}

export function isBrevoHttpConfigured(): boolean {
  const key = process.env.BREVO_API_KEY;
  return Boolean(key && key.startsWith("xkeysib-") && !key.includes("your-brevo-api-key"));
}

export function isBrevoSmtpConfigured(): boolean {
  const key = process.env.BREVO_SMTP_KEY;
  const user = process.env.BREVO_SMTP_USER;
  return Boolean(
    key &&
      key.startsWith("xsmtpsib-") &&
      !key.includes("your-brevo-smtp-key") &&
      user &&
      !user.includes("your-brevo-smtp-login")
  );
}

export function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY;
  return Boolean(key && key.startsWith("re_") && !key.includes("your_resend_api_key"));
}

export function getActiveEmailProvider():
  | "gmail_smtp"
  | "resend"
  | "brevo_http"
  | "brevo_smtp"
  | "none" {
  const explicit = (process.env.EMAIL_PROVIDER || "").trim().toLowerCase();

  // Strictly respect explicit EMAIL_PROVIDER=gmail (no Resend/Brevo fallback)
  if (explicit === "gmail") {
    return isGmailSmtpConfigured() ? "gmail_smtp" : "none";
  }
  if (explicit === "resend") {
    return isResendConfigured() ? "resend" : "none";
  }
  if (explicit === "brevo") {
    return isBrevoHttpConfigured() ? "brevo_http" : "none";
  }
  if (explicit === "brevo_smtp") {
    return isBrevoSmtpConfigured() ? "brevo_smtp" : "none";
  }

  if (isGmailSmtpConfigured()) return "gmail_smtp";
  if (isResendConfigured()) return "resend";
  if (isBrevoHttpConfigured()) return "brevo_http";
  if (isBrevoSmtpConfigured()) return "brevo_smtp";
  return "none";
}

export function sanitizeEmailProviderError(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("535") || lower.includes("username and password not accepted") || lower.includes("invalid login")) {
    return "Gmail SMTP authentication failed. Verify GMAIL_SMTP_USER and your Google App Password.";
  }
  if (lower.includes("testing emails") || lower.includes("verify a domain") || lower.includes("not verified")) {
    return "Email delivery failed because the sender domain is not verified with the email provider.";
  }
  if (lower.includes("api key") || lower.includes("unauthorized") || lower.includes("401")) {
    return "Email delivery failed due to invalid or expired email provider credentials.";
  }
  if (lower.includes("rate limit") || lower.includes("429")) {
    return "Email delivery temporarily rate-limited by the provider. Please retry shortly.";
  }
  if (lower.includes("econnrefused") || lower.includes("etimedout") || lower.includes("enotfound")) {
    return "Unable to reach SMTP server. Check network connectivity and SMTP host/port settings.";
  }
  const pass = process.env.GMAIL_SMTP_PASSWORD?.replace(/\s+/g, "");
  let cleaned = raw.replace(/(re_|xsmtpsib-|xkeysib-)[A-Za-z0-9_-]+/g, "[REDACTED]");
  if (pass) cleaned = cleaned.replaceAll(pass, "[REDACTED]");
  return cleaned.slice(0, 240);
}

export function buildBrandedEmailHtml(title: string, bodyHtml: string): string {
  return `
    <div style="font-family:Inter,Arial,sans-serif;background:#F8F9FA;padding:32px 16px;color:#171717;">
      <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E7EB;border-radius:10px;overflow:hidden;">
        <div style="height:4px;background:linear-gradient(90deg,#EA4335 25%,#4285F4 25%,#4285F4 50%,#34A853 50%,#34A853 75%,#FBBC05 75%);"></div>
        <div style="padding:28px;">
          <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#666666;">
            ${brandConfig.name} • ${brandConfig.tagline}
          </p>
          <h1 style="margin:0 0 16px;font-size:20px;font-weight:700;color:#171717;">${title}</h1>
          <div style="font-size:14px;line-height:1.65;color:#374151;">
            ${bodyHtml}
          </div>
          <hr style="margin:24px 0;border:none;border-top:1px solid #E5E7EB;" />
          <p style="margin:0;font-size:12px;color:#666666;">
            ${brandConfig.name} | ${brandConfig.tagline}<br/>
            Questions? Contact <a href="mailto:${brandConfig.contact.supportEmail}" style="color:#4285F4;">${brandConfig.contact.supportEmail}</a>
          </p>
        </div>
      </div>
    </div>
  `;
}

async function sendViaGmailSmtp(
  params: SendEmailParams,
  from: string,
  replyTo?: string
): Promise<string> {
  const host = process.env.GMAIL_SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.GMAIL_SMTP_PORT || 587);
  const user = process.env.GMAIL_SMTP_USER!.trim();
  const pass = process.env.GMAIL_SMTP_PASSWORD!.replace(/\s+/g, "");

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass },
  });

  const info = await transporter.sendMail({
    from,
    to: params.to,
    replyTo,
    subject: params.subject,
    html: params.html,
    text: params.text,
    attachments: params.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType || "application/pdf",
    })),
  });

  return info.messageId;
}

async function sendViaBrevoHttp(params: SendEmailParams, fromRaw: string, replyTo?: string): Promise<string> {
  const apiKey = process.env.BREVO_API_KEY!;
  const match = fromRaw.match(/^(.*)<([^>]+)>$/);
  const sender = match
    ? { name: match[1].trim().replace(/^"|"$/g, ""), email: match[2].trim() }
    : { name: brandConfig.name, email: fromRaw.trim() };

  const body: Record<string, unknown> = {
    sender,
    to: [{ email: params.to }],
    subject: params.subject,
    htmlContent: params.html,
  };
  if (params.text) body.textContent = params.text;
  if (replyTo) body.replyTo = { email: replyTo };
  if (params.attachments?.length) {
    body.attachment = params.attachments.map((a) => ({
      name: a.filename,
      content: a.content.toString("base64"),
    }));
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as { messageId?: string; message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Brevo HTTP ${res.status}`);
  }
  return data.messageId || `brevo-${Date.now()}`;
}

async function sendViaBrevoSmtp(params: SendEmailParams, from: string, replyTo?: string): Promise<string> {
  const host = process.env.BREVO_SMTP_HOST || "smtp-relay.brevo.com";
  const port = Number(process.env.BREVO_SMTP_PORT || 587);
  const user = process.env.BREVO_SMTP_USER!;
  const pass = process.env.BREVO_SMTP_KEY!;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const info = await transporter.sendMail({
    from,
    to: params.to,
    replyTo,
    subject: params.subject,
    html: params.html,
    text: params.text,
    attachments: params.attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType || "application/pdf",
    })),
  });
  return info.messageId;
}

export async function sendTransactionalEmail(params: SendEmailParams): Promise<EmailDispatchResult> {
  assertNoLocalhostInProductionEmail(params.html);
  const isTestEnv = process.env.NODE_ENV === "test";
  const allowInTest = process.env.ENABLE_EMAIL_IN_TEST === "true";

  if (params.idempotencyKey && isSupabaseAdminConfigured()) {
    const admin = createAdminSupabaseClient();
    const { data: existing } = await admin
      .from("email_events")
      .select("id, status")
      .eq("idempotency_key", params.idempotencyKey)
      .maybeSingle();

    if (existing && existing.status === "sent") {
      return { status: "duplicate_prevented" };
    }
  }

  const recordStatus = async (
    status: "sent" | "failed" | "skipped_unconfigured" | "skipped_test_env",
    providerId?: string,
    errorMsg?: string
  ) => {
    if (!isSupabaseAdminConfigured()) return;
    try {
      const admin = createAdminSupabaseClient();
      await admin.from("email_events").upsert(
        {
          idempotency_key: params.idempotencyKey ?? null,
          recipient_email: params.to,
          template_name: params.template,
          subject: params.subject,
          status,
          provider_message_id: providerId ?? null,
          last_error: errorMsg ?? null,
          attempts: 1,
          payload: params.payload ?? {},
        },
        { onConflict: "idempotency_key" }
      );
    } catch {
      // Do not block request if log write fails
    }
  };

  if (isTestEnv && !allowInTest) {
    await recordStatus("skipped_test_env");
    return { status: "skipped_test_env" };
  }

  const provider = getActiveEmailProvider();
  if (provider === "none") {
    const explicit = (process.env.EMAIL_PROVIDER || "").trim().toLowerCase();
    const reason =
      explicit === "gmail"
        ? "EMAIL_PROVIDER is set to gmail, but GMAIL_SMTP_USER or GMAIL_SMTP_PASSWORD is missing."
        : "No transactional email provider is configured.";
    await recordStatus("skipped_unconfigured", undefined, reason);
    return { status: "skipped_unconfigured", error: reason };
  }

  const gmailFrom = process.env.GMAIL_SMTP_USER
    ? `Triwiilow Internship Team <${process.env.GMAIL_SMTP_USER.trim()}>`
    : undefined;
  const from =
    provider === "gmail_smtp"
      ? process.env.EMAIL_FROM || gmailFrom || `${brandConfig.name} <${brandConfig.contact.email}>`
      : params.from ||
        process.env.EMAIL_FROM ||
        `${brandConfig.name} <${brandConfig.contact.email}>`;
  const replyTo =
    params.replyTo ||
    process.env.EMAIL_REPLY_TO ||
    (provider === "gmail_smtp" ? process.env.GMAIL_SMTP_USER : brandConfig.contact.supportEmail);

  if (provider === "gmail_smtp") {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const messageId = await sendViaGmailSmtp(params, from, replyTo);
        await recordStatus("sent", messageId);
        return { status: "accepted_by_provider", provider: "gmail_smtp", messageId };
      } catch (err) {
        const sanitized = sanitizeEmailProviderError(
          err instanceof Error ? err.message : "Gmail SMTP delivery error"
        );
        if (attempt === 2) {
          await recordStatus("failed", undefined, sanitized);
          return { status: "failed", provider: "gmail_smtp", error: sanitized };
        }
      }
    }
  }

  if (provider === "resend") {
    const resend = new Resend(process.env.RESEND_API_KEY);
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const { data, error } = await resend.emails.send({
          from,
          to: [params.to],
          replyTo,
          subject: params.subject,
          html: params.html,
          text: params.text,
          attachments: params.attachments?.map((a) => ({
            filename: a.filename,
            content: a.content,
          })),
        });
        if (error) {
          const sanitized = sanitizeEmailProviderError(error.message);
          if (attempt === 2) {
            await recordStatus("failed", undefined, sanitized);
            return { status: "failed", provider: "resend", error: sanitized };
          }
          continue;
        }
        await recordStatus("sent", data?.id);
        return { status: "accepted_by_provider", provider: "resend", messageId: data?.id };
      } catch (err) {
        const sanitized = sanitizeEmailProviderError(
          err instanceof Error ? err.message : "Resend delivery error"
        );
        if (attempt === 2) {
          await recordStatus("failed", undefined, sanitized);
          return { status: "failed", provider: "resend", error: sanitized };
        }
      }
    }
  }

  if (provider === "brevo_http") {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const messageId = await sendViaBrevoHttp(params, from, replyTo);
        await recordStatus("sent", messageId);
        return { status: "accepted_by_provider", provider: "brevo_http", messageId };
      } catch (err) {
        const sanitized = sanitizeEmailProviderError(
          err instanceof Error ? err.message : "Brevo HTTP error"
        );
        if (attempt === 2) {
          await recordStatus("failed", undefined, sanitized);
          return { status: "failed", provider: "brevo_http", error: sanitized };
        }
      }
    }
  }

  if (provider === "brevo_smtp") {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const messageId = await sendViaBrevoSmtp(params, from, replyTo);
        await recordStatus("sent", messageId);
        return { status: "accepted_by_provider", provider: "brevo_smtp", messageId };
      } catch (err) {
        const sanitized = sanitizeEmailProviderError(
          err instanceof Error ? err.message : "Brevo SMTP error"
        );
        if (attempt === 2) {
          await recordStatus("failed", undefined, sanitized);
          return { status: "failed", provider: "brevo_smtp", error: sanitized };
        }
      }
    }
  }

  return { status: "failed", error: "Email delivery failed." };
}
