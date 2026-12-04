import { PDFDocument, rgb, StandardFonts, type PDFPage, type PDFFont } from "pdf-lib";
import QRCode from "qrcode";
import { brandConfig } from "@/config/brand";
import { getCanonicalAppUrl } from "@/lib/app-url";
import { formatDate } from "@/lib/utils";

const BRAND_RED = rgb(234 / 255, 67 / 255, 53 / 255);
const BRAND_BLUE = rgb(66 / 255, 133 / 255, 244 / 255);
const BRAND_GREEN = rgb(52 / 255, 168 / 255, 83 / 255);
const BRAND_YELLOW = rgb(251 / 255, 188 / 255, 5 / 255);
const TEXT_DARK = rgb(23 / 255, 23 / 255, 23 / 255);
const TEXT_MUTED = rgb(90 / 255, 95 / 255, 105 / 255);

function drawTriwiilowLogoMark(page: PDFPage, x: number, topY: number, size: number) {
  const scale = size / 48;
  const paths = [
    { d: "M2 16 Q6 3 18 3 H32 L22 16Z", color: BRAND_RED },
    { d: "M22 16 L32 3 H47 Q42 16 33 16Z", color: BRAND_BLUE },
    { d: "M14 20 L25 17 L18 40 Q9 34 14 20Z", color: BRAND_GREEN },
    { d: "M25 17 H36 L25 43 Q18 49 15 42Z", color: BRAND_YELLOW },
  ];
  for (const p of paths) {
    page.drawSvgPath(p.d, { x, y: topY, scale, color: p.color });
  }
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

export interface CertificatePdfInput {
  verification_id: string;
  certificate_reference?: string | null;
  student_full_name: string;
  intern_id?: string | null;
  domain_name?: string | null;
  program_name: string;
  duration_label?: string | null;
  credential_type: string;
  heading_text?: string | null;
  body_wording?: string | null;
  official_start_date: string;
  scheduled_end_date?: string | null;
  actual_completion_date: string;
  issue_date: string | null;
  signatory_name: string;
  signatory_title: string;
  status: string;
  verificationBaseUrl?: string;
  signatureImageBytes?: Uint8Array | null;
  sealImageBytes?: Uint8Array | null;
  isSample?: boolean;
}

export async function generateCertificatePdfBuffer(cert: CertificatePdfInput): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([841.89, 595.28]); // A4 Landscape
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Clean white background & double border
  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    borderColor: rgb(0.88, 0.9, 0.92),
    borderWidth: 1.5,
  });
  page.drawRectangle({
    x: 32,
    y: 32,
    width: width - 64,
    height: height - 64,
    borderColor: rgb(0.93, 0.94, 0.96),
    borderWidth: 0.75,
  });

  // Top 4-color Triwiilow bar & geometric corner accents
  const segW = (width - 48) / 4;
  [BRAND_RED, BRAND_BLUE, BRAND_GREEN, BRAND_YELLOW].forEach((c, idx) => {
    page.drawRectangle({ x: 24 + segW * idx, y: height - 30, width: segW, height: 6, color: c });
  });
  page.drawRectangle({ x: 24, y: 24, width: 42, height: 4, color: BRAND_RED });
  page.drawRectangle({ x: width - 66, y: 24, width: 42, height: 4, color: BRAND_BLUE });

  // Original Triwiilow Logo & Wordmark
  drawTriwiilowLogoMark(page, 58, height - 48, 36);
  page.drawText(brandConfig.name.toUpperCase(), {
    x: 102,
    y: height - 66,
    size: 18,
    font: fontBold,
    color: TEXT_DARK,
  });
  page.drawText(brandConfig.tagline, {
    x: 102,
    y: height - 81,
    size: 9,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  const certRef = cert.certificate_reference || cert.verification_id;
  page.drawText(`Certificate ID: ${certRef}`, {
    x: width - 255,
    y: height - 66,
    size: 9.5,
    font: fontBold,
    color: TEXT_DARK,
  });
  if (cert.intern_id) {
    page.drawText(`Intern ID: ${cert.intern_id}`, {
      x: width - 255,
      y: height - 81,
      size: 9,
      font: fontRegular,
      color: TEXT_MUTED,
    });
  }

  // Credential Heading
  const credLabel =
    cert.heading_text ||
    (cert.credential_type === "supervised_internship"
      ? "CERTIFICATE OF INTERNSHIP COMPLETION"
      : "CERTIFICATE OF PROJECT-BASED TRAINING COMPLETION");

  page.drawText(credLabel, {
    x: 58,
    y: height - 130,
    size: 12.5,
    font: fontBold,
    color: BRAND_BLUE,
  });

  page.drawText("This is to certify that", {
    x: 58,
    y: height - 168,
    size: 12,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  // Auto-fit candidate name so long names never clip
  let nameSize = 32;
  while (nameSize > 20 && fontBold.widthOfTextAtSize(cert.student_full_name, nameSize) > width - 120) {
    nameSize -= 2;
  }
  page.drawText(cert.student_full_name, {
    x: 58,
    y: height - 208,
    size: nameSize,
    font: fontBold,
    color: TEXT_DARK,
  });

  const domainText = cert.domain_name ? ` in ${cert.domain_name}` : "";
  const bodyTemplate =
    cert.body_wording
      ?.replace("{program_name}", cert.program_name)
      .replace("{domain_name}", cert.domain_name || cert.program_name) ||
    `has successfully completed the ${cert.program_name}${domainText} at ${brandConfig.name}, having fulfilled the applicable project, evaluation and program requirements.`;

  const bodyLines = wrapText(bodyTemplate, fontRegular, 12, width - 120);
  let bodyY = height - 246;
  for (const line of bodyLines.slice(0, 3)) {
    page.drawText(line, {
      x: 58,
      y: bodyY,
      size: 12,
      font: fontRegular,
      color: rgb(0.28, 0.3, 0.34),
    });
    bodyY -= 18;
  }

  // Program Metadata Block
  const metaY = height - 328;
  const endDisplay = cert.scheduled_end_date
    ? formatDate(cert.scheduled_end_date)
    : formatDate(cert.actual_completion_date);
  const metaLines = [
    `Program Dates: ${formatDate(cert.official_start_date)} to ${endDisplay}${
      cert.duration_label ? `   |   Duration: ${cert.duration_label}` : ""
    }`,
    `Actual Completion Date: ${formatDate(cert.actual_completion_date)}   |   Date of Issue: ${formatDate(
      cert.issue_date || cert.actual_completion_date
    )}`,
  ];
  metaLines.forEach((ml, i) => {
    page.drawText(ml, {
      x: 58,
      y: metaY - i * 18,
      size: 10.5,
      font: fontRegular,
      color: TEXT_MUTED,
    });
  });

  // Authorized Signatory (left)
  if (cert.signatureImageBytes) {
    try {
      const sigImg = await pdfDoc
        .embedPng(cert.signatureImageBytes)
        .catch(() => pdfDoc.embedJpg(cert.signatureImageBytes!));
      page.drawImage(sigImg, { x: 58, y: 125, width: 110, height: 38 });
    } catch {
      // Fallback to typed signatory
    }
  }
  page.drawLine({
    start: { x: 58, y: 120 },
    end: { x: 248, y: 120 },
    thickness: 1,
    color: rgb(0.75, 0.77, 0.8),
  });
  page.drawText(cert.signatory_name, {
    x: 58,
    y: 102,
    size: 12,
    font: fontBold,
    color: TEXT_DARK,
  });
  page.drawText(`${cert.signatory_title} · Authorized Signatory`, {
    x: 58,
    y: 86,
    size: 9.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  // Company Seal (center-left)
  if (cert.sealImageBytes) {
    try {
      const sealImg = await pdfDoc
        .embedPng(cert.sealImageBytes)
        .catch(() => pdfDoc.embedJpg(cert.sealImageBytes!));
      page.drawImage(sealImg, { x: 310, y: 80, width: 70, height: 70 });
    } catch {
      // Skip invalid seal image
    }
  }

  // Scannable Verification QR Code (bottom-right)
  const baseUrl = (
    cert.verificationBaseUrl ||
    getCanonicalAppUrl({ allowLocalhostInProd: Boolean(cert.isSample) })
  ).replace(/\/$/, "");
  const verifyUrl = `${baseUrl}/verify/${encodeURIComponent(cert.verification_id)}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 240,
    margin: 1,
    color: { dark: "#171717", light: "#FFFFFF" },
  });
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64");
  const qrImage = await pdfDoc.embedPng(qrBytes);
  page.drawImage(qrImage, { x: width - 166, y: 74, width: 98, height: 98 });

  page.drawText("Scan to Verify", {
    x: width - 166,
    y: 62,
    size: 8.5,
    font: fontBold,
    color: TEXT_DARK,
  });
  page.drawText(`Ref: ${certRef}`, {
    x: 58,
    y: 52,
    size: 8,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  // Sample / Revoked watermark if applicable
  if (cert.isSample || cert.status === "revoked") {
    page.drawText(cert.status === "revoked" ? "REVOKED" : "SAMPLE — NOT VALID", {
      x: width / 2 - 140,
      y: height / 2 - 15,
      size: 36,
      font: fontBold,
      color: rgb(0.92, 0.26, 0.21),
      opacity: 0.22,
    });
  }

  const saved = await pdfDoc.save();
  return Buffer.from(saved);
}
