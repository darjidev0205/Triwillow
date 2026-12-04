import { isProductionRuntime } from "@/lib/app-url";

export interface EnvValidationItem {
  key: string;
  category: "core" | "supabase" | "email" | "google_sheets" | "payments" | "cron";
  required: boolean;
  status: "configured" | "missing" | "placeholder" | "invalid";
  note: string;
}

const PLACEHOLDER_PATTERNS = [
  "NEXT_PUBLIC_APP_URL",
  "YOUR_API_KEY",
  "YOUR_SUPABASE_URL",
  "your-project-ref",
  "your-supabase-",
  "your-gmail@",
  "your-16-char-",
  "your_key_id",
  "your_razorpay_",
  "YOUR_PRIVATE_KEY",
  "replace-with-",
];

export function isPlaceholderEnvValue(value: string | undefined): boolean {
  if (!value || !value.trim()) return false;
  return PLACEHOLDER_PATTERNS.some((p) => value.includes(p));
}

export function validateEnvironmentConfiguration(): {
  items: EnvValidationItem[];
  criticalIssues: string[];
} {
  const isProd = isProductionRuntime();

  const check = (
    key: string,
    category: EnvValidationItem["category"],
    required: boolean,
    extraCheck?: (v: string) => string | null
  ): EnvValidationItem => {
    const val = process.env[key];
    if (!val || !val.trim()) {
      return {
        key,
        category,
        required,
        status: "missing",
        note: required ? "Required variable is not set" : "Optional integration not configured",
      };
    }
    if (isPlaceholderEnvValue(val)) {
      return {
        key,
        category,
        required,
        status: "placeholder",
        note: "Contains placeholder text — replace with real configuration",
      };
    }
    if (extraCheck) {
      const err = extraCheck(val);
      if (err) {
        return { key, category, required, status: "invalid", note: err };
      }
    }
    return { key, category, required, status: "configured", note: "Valid" };
  };

  const items: EnvValidationItem[] = [
    check("NEXT_PUBLIC_APP_URL", "core", true, (v) => {
      try {
        const u = new URL(v);
        if (isProd && (u.hostname === "localhost" || u.hostname === "127.0.0.1")) {
          return "Cannot be localhost in production";
        }
        if (isProd && u.protocol !== "https:") {
          return "Must use HTTPS in production";
        }
        return null;
      } catch {
        return "Invalid URL format (ERR_INVALID_URL)";
      }
    }),
    check("NEXT_PUBLIC_SUPABASE_URL", "supabase", true, (v) =>
      v.startsWith("https://") ? null : "Must start with https://"
    ),
    check("NEXT_PUBLIC_SUPABASE_ANON_KEY", "supabase", true),
    check("SUPABASE_SERVICE_ROLE_KEY", "supabase", true),
    check("GMAIL_SMTP_USER", "email", true),
    check("GMAIL_SMTP_PASSWORD", "email", true),
    check("GOOGLE_SERVICE_ACCOUNT_EMAIL", "google_sheets", false),
    check("GOOGLE_PRIVATE_KEY", "google_sheets", false, (v) =>
      v.includes("BEGIN PRIVATE KEY") ? null : "Invalid PEM private key"
    ),
    check("RAZORPAY_KEY_ID", "payments", false),
    check("RAZORPAY_KEY_SECRET", "payments", false),
    check("RAZORPAY_WEBHOOK_SECRET", "payments", false),
    check("CRON_SECRET", "cron", false),
  ];

  const criticalIssues = items
    .filter((i) => i.required && i.status !== "configured")
    .map((i) => `${i.key}: ${i.note}`);

  return { items, criticalIssues };
}
