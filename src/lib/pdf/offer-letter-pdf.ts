import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export interface OfferLetterPdfData {
  referenceNumber: string;
  issueDateFormatted: string;
  programType: "supervised_internship" | "project_training";
  heading?: string;
  companyName: string;
  tagline: string;
  website: string;
  contactEmail: string;
  candidateName: string;
  candidateEmail: string;
  internId: string;
  domainName: string;
  programTitle: string;
  durationDays: number;
  startDateFormatted: string;
  endDateFormatted: string;
  programMode: string;
  batchName: string;
  introParagraph?: string;
  terms: string[];
  closingText?: string;
  signatoryName: string;
  signatoryDesignation: string;
  signatureEnabled?: boolean;
  signatureImageBytes?: Uint8Array | null;
  sealEnabled?: boolean;
  sealImageBytes?: Uint8Array | null;
}

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN_X = 48;
const CONTENT_WIDTH = A4_WIDTH - MARGIN_X * 2;

const BRAND_RED = rgb(234 / 255, 67 / 255, 53 / 255);
const BRAND_BLUE = rgb(66 / 255, 133 / 255, 244 / 255);
const BRAND_GREEN = rgb(52 / 255, 168 / 255, 83 / 255);
const BRAND_YELLOW = rgb(251 / 255, 188 / 255, 5 / 255);
const TEXT_DARK = rgb(23 / 255, 23 / 255, 23 / 255);
const TEXT_MUTED = rgb(90 / 255, 95 / 255, 105 / 255);
const BORDER_LIGHT = rgb(220 / 255, 224 / 255, 230 / 255);
const ROW_TINT = rgb(248 / 255, 249 / 255, 251 / 255);

export function formatOfferLetterDate(dateInput: string | Date): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return String(dateInput).slice(0, 10);
  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = d.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  const year = d.getUTCFullYear();
  return `${day} ${month} ${year}`;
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

function drawTriwiilowLogoMark(page: PDFPage, x: number, topY: number, size: number) {
  const scale = size / 48;
  // pdf-lib drawSvgPath uses top-left relative coordinates with Y going down when using scale
  const paths: Array<{ d: string; color: ReturnType<typeof rgb> }> = [
    { d: "M2 16 Q6 3 18 3 H32 L22 16Z", color: BRAND_RED },
    { d: "M22 16 L32 3 H47 Q42 16 33 16Z", color: BRAND_BLUE },
    { d: "M14 20 L25 17 L18 40 Q9 34 14 20Z", color: BRAND_GREEN },
    { d: "M25 17 H36 L25 43 Q18 49 15 42Z", color: BRAND_YELLOW },
  ];
  for (const p of paths) {
    page.drawSvgPath(p.d, {
      x,
      y: topY,
      scale,
      color: p.color,
    });
  }
}

function drawFourColorRule(page: PDFPage, y: number) {
  const seg = CONTENT_WIDTH / 4;
  const colors = [BRAND_RED, BRAND_BLUE, BRAND_GREEN, BRAND_YELLOW];
  colors.forEach((color, idx) => {
    page.drawRectangle({
      x: MARGIN_X + seg * idx,
      y,
      width: seg,
      height: 2.5,
      color,
    });
  });
}

function drawFooter(
  page: PDFPage,
  fontRegular: PDFFont,
  fontBold: PDFFont,
  data: OfferLetterPdfData
) {
  const yRule = 52;
  drawFourColorRule(page, yRule);
  page.drawText(`${data.companyName} | ${data.tagline}`, {
    x: MARGIN_X,
    y: 36,
    size: 8.5,
    font: fontBold,
    color: TEXT_DARK,
  });
  const rightText = `${data.website}  |  ${data.contactEmail}`;
  const rw = fontRegular.widthOfTextAtSize(rightText, 8.5);
  page.drawText(rightText, {
    x: A4_WIDTH - MARGIN_X - rw,
    y: 36,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });
}

export async function generateOfferLetterPdf(data: OfferLetterPdfData): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${data.companyName} Offer Letter - ${data.internId}`);
  pdfDoc.setAuthor(data.companyName);
  pdfDoc.setSubject(`Offer Letter ${data.referenceNumber}`);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let y = A4_HEIGHT - 46;

  // Header: Upper-left logo + name + tagline
  drawTriwiilowLogoMark(page, MARGIN_X, y + 4, 34);
  page.drawText(data.companyName, {
    x: MARGIN_X + 44,
    y: y - 10,
    size: 16,
    font: fontBold,
    color: TEXT_DARK,
  });
  page.drawText(data.tagline, {
    x: MARGIN_X + 44,
    y: y - 24,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  // Upper-right: Website & Contact Email
  const webW = fontBold.widthOfTextAtSize(data.website, 9);
  page.drawText(data.website, {
    x: A4_WIDTH - MARGIN_X - webW,
    y: y - 10,
    size: 9,
    font: fontBold,
    color: BRAND_BLUE,
  });
  const emailW = fontRegular.widthOfTextAtSize(data.contactEmail, 9);
  page.drawText(data.contactEmail, {
    x: A4_WIDTH - MARGIN_X - emailW,
    y: y - 23,
    size: 9,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  y -= 40;
  drawFourColorRule(page, y);
  y -= 22;

  // Reference & Issue Date
  page.drawText(`Reference: ${data.referenceNumber}`, {
    x: MARGIN_X,
    y,
    size: 9.5,
    font: fontBold,
    color: TEXT_DARK,
  });
  const dateLabel = `Date of Issue: ${data.issueDateFormatted}`;
  const dateW = fontRegular.widthOfTextAtSize(dateLabel, 9.5);
  page.drawText(dateLabel, {
    x: A4_WIDTH - MARGIN_X - dateW,
    y,
    size: 9.5,
    font: fontRegular,
    color: TEXT_DARK,
  });

  y -= 28;

  // Centered Heading
  const heading =
    data.heading ||
    (data.programType === "project_training"
      ? "PROJECT-BASED TRAINING ENROLLMENT LETTER"
      : "INTERNSHIP OFFER LETTER");
  const headingSize = heading.length > 30 ? 13.5 : 15;
  const headingW = fontBold.widthOfTextAtSize(heading, headingSize);
  page.drawText(heading, {
    x: (A4_WIDTH - headingW) / 2,
    y,
    size: headingSize,
    font: fontBold,
    color: TEXT_DARK,
  });

  y -= 26;

  // Greeting & Intro
  const greetingLines = wrapText(`Dear ${data.candidateName},`, fontBold, 10.5, CONTENT_WIDTH);
  for (const line of greetingLines) {
    page.drawText(line, { x: MARGIN_X, y, size: 10.5, font: fontBold, color: TEXT_DARK });
    y -= 16;
  }

  y -= 2;
  const intro =
    data.introParagraph ||
    `We are pleased to offer you a position in the ${data.domainName} program at ${data.companyName}. This program is designed to develop practical knowledge and professional skills through structured projects, learning activities, and appropriate evaluation. Your program details are provided below.`;

  for (const line of wrapText(intro, fontRegular, 10, CONTENT_WIDTH)) {
    page.drawText(line, { x: MARGIN_X, y, size: 10, font: fontRegular, color: TEXT_DARK });
    y -= 14.5;
  }

  y -= 10;

  // Structured Candidate & Program Details Table
  const detailRows: Array<[string, string]> = [
    ["Candidate Name", data.candidateName],
    ["Registered Email", data.candidateEmail],
    ["Intern ID", data.internId],
    ["Assigned Domain", data.domainName],
    ["Program Title", data.programTitle],
    [
      "Program Type",
      data.programType === "project_training"
        ? "Project-Based Training Program"
        : "Supervised Internship Program",
    ],
    ["Duration", `${data.durationDays} Days`],
    ["Start Date", data.startDateFormatted],
    ["End Date", data.endDateFormatted],
    ["Mode", data.programMode || "Remote / Online"],
    ["Batch / Cohort", data.batchName || "Standard Cohort"],
  ];

  const col1W = 155;
  const col2W = CONTENT_WIDTH - col1W;

  for (let i = 0; i < detailRows.length; i++) {
    const [label, value] = detailRows[i];
    const wrappedVal = wrapText(value, fontRegular, 9.5, col2W - 16);
    const rowH = Math.max(20, wrappedVal.length * 13 + 7);

    if (y - rowH < 90) {
      drawFooter(page, fontRegular, fontBold, data);
      page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      y = A4_HEIGHT - 56;
    }

    page.drawRectangle({
      x: MARGIN_X,
      y: y - rowH,
      width: CONTENT_WIDTH,
      height: rowH,
      color: i % 2 === 0 ? ROW_TINT : rgb(1, 1, 1),
      borderColor: BORDER_LIGHT,
      borderWidth: 0.6,
    });

    page.drawText(label, {
      x: MARGIN_X + 10,
      y: y - 13.5,
      size: 9.5,
      font: fontBold,
      color: TEXT_DARK,
    });

    wrappedVal.forEach((line, li) => {
      page.drawText(line, {
        x: MARGIN_X + col1W + 8,
        y: y - 13.5 - li * 13,
        size: 9.5,
        font: fontRegular,
        color: TEXT_DARK,
      });
    });

    y -= rowH;
  }

  y -= 18;

  // Terms and Conditions
  if (y < 140) {
    drawFooter(page, fontRegular, fontBold, data);
    page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
    y = A4_HEIGHT - 56;
  }

  page.drawText("Terms and Conditions", {
    x: MARGIN_X,
    y,
    size: 11,
    font: fontBold,
    color: TEXT_DARK,
  });
  y -= 15;

  for (let i = 0; i < data.terms.length; i++) {
    const wrapped = wrapText(`${i + 1}. ${data.terms[i]}`, fontRegular, 9, CONTENT_WIDTH - 8);
    const blockH = wrapped.length * 12.5 + 3;
    if (y - blockH < 105) {
      drawFooter(page, fontRegular, fontBold, data);
      page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      y = A4_HEIGHT - 56;
    }
    for (const line of wrapped) {
      page.drawText(line, {
        x: MARGIN_X + 4,
        y,
        size: 9,
        font: fontRegular,
        color: TEXT_MUTED,
      });
      y -= 12.5;
    }
    y -= 2;
  }

  y -= 10;

  // Closing & Signatory block
  if (y < 145) {
    drawFooter(page, fontRegular, fontBold, data);
    page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
    y = A4_HEIGHT - 56;
  }

  const closing =
    data.closingText ||
    "We look forward to supporting your professional growth and practical learning journey.";
  for (const line of wrapText(closing, fontRegular, 9.5, CONTENT_WIDTH)) {
    page.drawText(line, { x: MARGIN_X, y, size: 9.5, font: fontRegular, color: TEXT_DARK });
    y -= 14;
  }

  y -= 14;
  page.drawText(`For ${data.companyName},`, {
    x: MARGIN_X,
    y,
    size: 9.5,
    font: fontBold,
    color: TEXT_DARK,
  });

  // Optional uploaded signature image
  if (data.signatureEnabled && data.signatureImageBytes) {
    try {
      const sigImg = await pdfDoc
        .embedPng(data.signatureImageBytes)
        .catch(() => pdfDoc.embedJpg(data.signatureImageBytes!));
      const dims = sigImg.scaleToFit(120, 40);
      page.drawImage(sigImg, {
        x: MARGIN_X,
        y: y - 46,
        width: dims.width,
        height: dims.height,
      });
    } catch {
      // Ignore invalid image bytes safely
    }
  }

  // Optional decorative company seal (right side)
  if (data.sealEnabled) {
    if (data.sealImageBytes) {
      try {
        const sealImg = await pdfDoc
          .embedPng(data.sealImageBytes)
          .catch(() => pdfDoc.embedJpg(data.sealImageBytes!));
        const dims = sealImg.scaleToFit(72, 72);
        page.drawImage(sealImg, {
          x: A4_WIDTH - MARGIN_X - dims.width - 10,
          y: y - 62,
          width: dims.width,
          height: dims.height,
        });
      } catch {
        // Fallback decorative seal skipped if invalid
      }
    } else {
      const cx = A4_WIDTH - MARGIN_X - 46;
      const cy = y - 34;
      page.drawCircle({
        x: cx,
        y: cy,
        size: 32,
        borderColor: BRAND_BLUE,
        borderWidth: 1.5,
      });
      page.drawCircle({
        x: cx,
        y: cy,
        size: 26,
        borderColor: BRAND_RED,
        borderWidth: 0.8,
      });
      const sealTxt = data.companyName.toUpperCase();
      const sw = fontBold.widthOfTextAtSize(sealTxt, 7);
      page.drawText(sealTxt, {
        x: cx - sw / 2,
        y: cy - 2.5,
        size: 7,
        font: fontBold,
        color: TEXT_DARK,
      });
    }
  }

  y -= data.signatureEnabled && data.signatureImageBytes ? 58 : 26;
  page.drawText(data.signatoryName, {
    x: MARGIN_X,
    y,
    size: 10.5,
    font: fontBold,
    color: TEXT_DARK,
  });
  y -= 13;
  page.drawText(data.signatoryDesignation, {
    x: MARGIN_X,
    y,
    size: 9,
    font: fontRegular,
    color: TEXT_MUTED,
  });
  y -= 12;
  page.drawText("Authorized Signatory", {
    x: MARGIN_X,
    y,
    size: 8.5,
    font: fontBold,
    color: TEXT_MUTED,
  });

  drawFooter(page, fontRegular, fontBold, data);

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}
