import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export interface DomainSubmissionConfig {
  label: string;
  require_github: boolean;
  require_live_url: boolean;
  require_demo_video: boolean;
  require_drive_or_figma: boolean;
  show_github: boolean;
  show_live_url: boolean;
  show_demo_video: boolean;
  show_figma_url: boolean;
  show_drive_url: boolean;
  allow_file_uploads: boolean;
  max_file_size_mb: number;
  allowed_extensions: string[];
  deliverable_checklist: string[];
  passing_score: number;
  safety_notice?: string;
}

export function getDomainSubmissionPreset(domainSlug: string): DomainSubmissionConfig {
  const slug = domainSlug.toLowerCase();

  if (slug.includes("ui-ux")) {
    return {
      label: "UI/UX Design Deliverables",
      require_github: false,
      require_live_url: false,
      require_demo_video: false,
      require_drive_or_figma: true,
      show_github: false,
      show_live_url: true,
      show_demo_video: true,
      show_figma_url: true,
      show_drive_url: true,
      allow_file_uploads: true,
      max_file_size_mb: 15,
      allowed_extensions: ["pdf", "png", "jpg", "jpeg", "webp"],
      deliverable_checklist: [
        "Figma project URL & clickable prototype",
        "Wireframes & user research summary",
        "Case study PDF or design screenshots",
      ],
      passing_score: 70,
    };
  }

  if (slug.includes("video")) {
    return {
      label: "Video Editing & UGC Deliverables",
      require_github: false,
      require_live_url: false,
      require_demo_video: true,
      require_drive_or_figma: true,
      show_github: false,
      show_live_url: false,
      show_demo_video: true,
      show_figma_url: false,
      show_drive_url: true,
      allow_file_uploads: true,
      max_file_size_mb: 15,
      allowed_extensions: ["pdf", "png", "jpg", "jpeg", "webp"],
      deliverable_checklist: [
        "Final exported video link or Google Drive link",
        "Editing documentation & before/after samples",
        "Licensed/authorized source material references",
      ],
      passing_score: 70,
      safety_notice: "For large video exports, share an authorized Google Drive or unlisted video link.",
    };
  }

  if (slug.includes("marketing") || slug.includes("social-media")) {
    return {
      label: "Marketing & Content Deliverables",
      require_github: false,
      require_live_url: false,
      require_demo_video: false,
      require_drive_or_figma: true,
      show_github: false,
      show_live_url: true,
      show_demo_video: true,
      show_figma_url: true,
      show_drive_url: true,
      allow_file_uploads: true,
      max_file_size_mb: 15,
      allowed_extensions: ["pdf", "png", "jpg", "jpeg", "webp", "zip"],
      deliverable_checklist: [
        "Campaign strategy PDF / presentation",
        "Content calendar & creative samples",
        "Audience research & analytics report",
      ],
      passing_score: 70,
    };
  }

  if (slug.includes("cybersecurity")) {
    return {
      label: "Cybersecurity (Authorized Lab) Deliverables",
      require_github: false,
      require_live_url: false,
      require_demo_video: false,
      require_drive_or_figma: false,
      show_github: true,
      show_live_url: false,
      show_demo_video: true,
      show_figma_url: false,
      show_drive_url: true,
      allow_file_uploads: true,
      max_file_size_mb: 15,
      allowed_extensions: ["pdf", "png", "jpg", "jpeg", "webp", "md", "zip"],
      deliverable_checklist: [
        "Authorized lab report & defensive assessment",
        "Configuration & remediation recommendations",
        "Sanitized screenshots (no real third-party targets)",
      ],
      passing_score: 70,
      safety_notice: "Submissions must strictly cover authorized lab environments and defensive remediation.",
    };
  }

  if (slug.includes("data-science") || slug.includes("artificial-intelligence") || slug.includes("machine-learning")) {
    return {
      label: "AI / ML / Data Science Deliverables",
      require_github: true,
      require_live_url: false,
      require_demo_video: false,
      require_drive_or_figma: false,
      show_github: true,
      show_live_url: true,
      show_demo_video: true,
      show_figma_url: false,
      show_drive_url: true,
      allow_file_uploads: true,
      max_file_size_mb: 15,
      allowed_extensions: ["pdf", "png", "jpg", "jpeg", "webp", "ipynb", "zip", "md"],
      deliverable_checklist: [
        "GitHub repository or Jupyter Notebook (.ipynb)",
        "Dataset references & evaluation/findings report",
        "Model limitations & documentation",
      ],
      passing_score: 70,
    };
  }

  if (slug.includes("cloud") || slug.includes("devops")) {
    return {
      label: "Cloud & DevOps Deliverables",
      require_github: true,
      require_live_url: false,
      require_demo_video: false,
      require_drive_or_figma: false,
      show_github: true,
      show_live_url: true,
      show_demo_video: true,
      show_figma_url: false,
      show_drive_url: true,
      allow_file_uploads: true,
      max_file_size_mb: 15,
      allowed_extensions: ["pdf", "png", "jpg", "jpeg", "webp", "zip", "md"],
      deliverable_checklist: [
        "Infrastructure / CI/CD repository",
        "Architecture diagram & security/cost notes",
        "Resource cleanup confirmation",
      ],
      passing_score: 70,
    };
  }

  return {
    label: "Software & Web Engineering Deliverables",
    require_github: true,
    require_live_url: false,
    require_demo_video: false,
    require_drive_or_figma: false,
    show_github: true,
    show_live_url: true,
    show_demo_video: true,
    show_figma_url: false,
    show_drive_url: true,
    allow_file_uploads: true,
    max_file_size_mb: 15,
    allowed_extensions: ["pdf", "png", "jpg", "jpeg", "webp", "zip", "md"],
    deliverable_checklist: [
      "GitHub repository URL with README documentation",
      "Live deployment URL or demonstration video",
      "Responsive screenshots or archive",
    ],
    passing_score: 70,
  };
}

export async function getEffectiveSubmissionConfig(
  domainSlug: string,
  projectId: string
): Promise<DomainSubmissionConfig> {
  const base = getDomainSubmissionPreset(domainSlug);
  const admin = createAdminSupabaseClient();
  const { data: override } = await admin
    .from("project_submission_requirements")
    .select("*")
    .eq("project_id", projectId)
    .maybeSingle();

  if (!override) return base;

  return {
    ...base,
    require_github: override.require_github,
    require_live_url: override.require_live_url,
    require_demo_video: override.require_demo_video,
    require_drive_or_figma: override.require_drive_or_figma,
    allow_file_uploads: override.allow_file_uploads,
    max_file_size_mb: override.max_file_size_mb,
    allowed_extensions: Array.isArray(override.allowed_extensions)
      ? (override.allowed_extensions as string[])
      : base.allowed_extensions,
    deliverable_checklist:
      Array.isArray(override.deliverable_checklist) && override.deliverable_checklist.length > 0
        ? (override.deliverable_checklist as string[])
        : base.deliverable_checklist,
    passing_score: override.passing_score ?? base.passing_score,
  };
}

export function isSafeExternalUrl(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const BLOCKED_EXTENSIONS = new Set([
  "exe", "bat", "cmd", "sh", "ps1", "msi", "dll", "php", "jsp", "asp", "js", "mjs", "cjs", "vbs",
]);

export function validateAttachmentUpload(params: {
  fileName: string;
  sizeBytes: number;
  buffer: Buffer;
  allowedExtensions: string[];
  maxSizeMb: number;
}): { ok: true; ext: string; fileKind: string } | { ok: false; error: string } {
  const ext = (params.fileName.split(".").pop() || "").toLowerCase();
  if (!ext || BLOCKED_EXTENSIONS.has(ext)) {
    return { ok: false, error: "Executable or script files are not permitted." };
  }
  if (!params.allowedExtensions.includes(ext)) {
    return {
      ok: false,
      error: `File type .${ext} is not allowed. Permitted: ${params.allowedExtensions.join(", ")}`,
    };
  }
  const maxBytes = params.maxSizeMb * 1024 * 1024;
  if (params.sizeBytes <= 0 || params.sizeBytes > maxBytes) {
    return {
      ok: false,
      error: `File size must be between 1 byte and ${params.maxSizeMb} MB.`,
    };
  }

  // Magic-byte signature checks for common binary formats
  const head = params.buffer.subarray(0, 8);
  if (ext === "pdf" && head.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return { ok: false, error: "Invalid PDF file signature." };
  }
  if (ext === "png" && !(head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47)) {
    return { ok: false, error: "Invalid PNG file signature." };
  }
  if ((ext === "jpg" || ext === "jpeg") && !(head[0] === 0xff && head[1] === 0xd8)) {
    return { ok: false, error: "Invalid JPEG file signature." };
  }
  if (ext === "zip" && !(head[0] === 0x50 && head[1] === 0x4b)) {
    return { ok: false, error: "Invalid ZIP archive signature." };
  }

  const fileKind =
    ext === "pdf"
      ? "pdf_report"
      : ext === "zip"
      ? "zip_archive"
      : ext === "ipynb"
      ? "notebook"
      : ["png", "jpg", "jpeg", "webp"].includes(ext)
      ? "screenshot"
      : "document";

  return { ok: true, ext, fileKind };
}

export async function recalculateVerifiedProgressAndEligibility(enrollmentId: string) {
  const { evaluateProgramCompletionEligibility } = await import(
    "@/services/phase4-completion-service"
  );
  const report = await evaluateProgramCompletionEligibility(enrollmentId);
  if (!report) return null;

  return {
    approvedCount: report.approvedProjectsCount,
    requiredCount: report.requiredProjectsCount,
    progressPct: report.verifiedProgressPct,
    requiredMet: report.approvedProjectsCount >= report.requiredProjectsCount,
    eligibleForCompletion: report.eligibleForCompletion,
    statusMessage: report.nextStepMessage,
  };
}
