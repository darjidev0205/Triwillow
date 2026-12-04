import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  getDomainSubmissionPreset,
  isSafeExternalUrl,
  validateAttachmentUpload,
} from "@/services/phase3-submission-service";

describe("Phase 3 Submissions, Uploads & Security", () => {
  it("provides domain-specific submission requirements", () => {
    const web = getDomainSubmissionPreset("full-stack-web-development");
    expect(web.require_github).toBe(true);
    expect(web.show_figma_url).toBe(false);

    const uiux = getDomainSubmissionPreset("ui-ux-design");
    expect(uiux.require_github).toBe(false);
    expect(uiux.require_drive_or_figma).toBe(true);
    expect(uiux.show_figma_url).toBe(true);

    const sec = getDomainSubmissionPreset("cybersecurity");
    expect(sec.safety_notice).toContain("authorized lab");
  });

  it("blocks SSRF and unsafe external URLs", () => {
    expect(isSafeExternalUrl("https://github.com/triwillo/demo")).toBe(true);
    expect(isSafeExternalUrl("http://localhost:3000/admin")).toBe(false);
    expect(isSafeExternalUrl("http://127.0.0.1:8080")).toBe(false);
    expect(isSafeExternalUrl("http://192.168.1.10/secret")).toBe(false);
    expect(isSafeExternalUrl("http://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isSafeExternalUrl("javascript:alert(1)")).toBe(false);
  });

  it("validates file uploads, magic bytes, and blocks executables", () => {
    const exeCheck = validateAttachmentUpload({
      fileName: "payload.exe",
      sizeBytes: 100,
      buffer: Buffer.from("MZ..."),
      allowedExtensions: ["pdf", "png", "zip"],
      maxSizeMb: 15,
    });
    expect(exeCheck.ok).toBe(false);

    const fakePdf = validateAttachmentUpload({
      fileName: "report.pdf",
      sizeBytes: 100,
      buffer: Buffer.from("NOT_A_PDF"),
      allowedExtensions: ["pdf", "png"],
      maxSizeMb: 15,
    });
    expect(fakePdf.ok).toBe(false);

    const validPdf = validateAttachmentUpload({
      fileName: "report.pdf",
      sizeBytes: 120,
      buffer: Buffer.from("%PDF-1.4\n%test"),
      allowedExtensions: ["pdf", "png"],
      maxSizeMb: 15,
    });
    expect(validPdf.ok).toBe(true);
  });
});
