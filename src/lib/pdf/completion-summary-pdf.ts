import { PDFDocument, StandardFonts, rgb, type PDFPage } from "pdf-lib";

export interface CompletionSummaryPdfData {
  companyName: string;
  tagline: string;
  website: string;
  internName: string;
  internId: string;
  internEmail: string;
  domainName: string;
  programTitle: string;
  startDateFormatted: string;
  endDateFormatted: string;
  actualCompletionDateFormatted: string;
  reportGeneratedDateFormatted: string;
  completionStatus: string;
  verifiedProgressPct: number;
  approvedProjects: Array<{
    title: string;
    score: number | null;
    approvedDate: string;
  }>;
  assessmentSummary?: {
    title: string;
    percentage: number | null;
    passed: boolean;
    attemptNumber: number;
  } | null;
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

export async function generateCompletionSummaryPdf(
  data: CompletionSummaryPdfData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // White A4 background
  page.drawRectangle({
    x: 0,
    y: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    color: rgb(1, 1, 1),
  });

  // Header
  drawTriwiilowLogoMark(page, MARGIN_X, A4_HEIGHT - 42, 34);
  page.drawText(data.companyName, {
    x: MARGIN_X + 44,
    y: A4_HEIGHT - 56,
    size: 18,
    font: fontBold,
    color: TEXT_DARK,
  });
  page.drawText(data.tagline, {
    x: MARGIN_X + 44,
    y: A4_HEIGHT - 70,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });
  page.drawText(`Generated: ${data.reportGeneratedDateFormatted}`, {
    x: A4_WIDTH - MARGIN_X - 150,
    y: A4_HEIGHT - 56,
    size: 8.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  // Four-color brand line
  const barY = A4_HEIGHT - 86;
  const segW = CONTENT_WIDTH / 4;
  [BRAND_RED, BRAND_BLUE, BRAND_GREEN, BRAND_YELLOW].forEach((c, idx) => {
    page.drawRectangle({
      x: MARGIN_X + idx * segW,
      y: barY,
      width: segW,
      height: 3,
      color: c,
    });
  });

  // Title & explicit disclaimer
  let y = barY - 28;
  page.drawText("PROGRAM COMPLETION REPORT", {
    x: MARGIN_X,
    y,
    size: 15,
    font: fontBold,
    color: TEXT_DARK,
  });
  y -= 15;
  page.drawText("This report is not the final internship certificate.", {
    x: MARGIN_X,
    y,
    size: 9,
    font: fontBold,
    color: BRAND_RED,
  });

  // Candidate & Program Summary Box
  y -= 18;
  const boxHeight = 112;
  page.drawRectangle({
    x: MARGIN_X,
    y: y - boxHeight,
    width: CONTENT_WIDTH,
    height: boxHeight,
    color: ROW_TINT,
    borderColor: BORDER_LIGHT,
    borderWidth: 1,
  });

  const rows = [
    ["Intern Name", data.internName, "Intern ID", data.internId],
    ["Email", data.internEmail, "Assigned Domain", data.domainName],
    ["Program", data.programTitle, "Completion Status", data.completionStatus.replace(/_/g, " ").toUpperCase()],
    ["Start / End Date", `${data.startDateFormatted} – ${data.endDateFormatted}`, "Actual Completion", data.actualCompletionDateFormatted],
    ["Verified Progress", `${data.verifiedProgressPct}%`, "Approved Projects", String(data.approvedProjects.length)],
  ];

  let rowY = y - 18;
  for (const [l1, v1, l2, v2] of rows) {
    page.drawText(`${l1}:`, { x: MARGIN_X + 12, y: rowY, size: 8.5, font: fontBold, color: TEXT_MUTED });
    page.drawText(v1.slice(0, 34), { x: MARGIN_X + 92, y: rowY, size: 8.5, font: fontRegular, color: TEXT_DARK });
    page.drawText(`${l2}:`, { x: MARGIN_X + 265, y: rowY, size: 8.5, font: fontBold, color: TEXT_MUTED });
    page.drawText(v2.slice(0, 32), { x: MARGIN_X + 355, y: rowY, size: 8.5, font: fontBold, color: TEXT_DARK });
    rowY -= 20;
  }

  y = y - boxHeight - 24;

  // Approved Projects Table
  page.drawText("Verified Approved Projects", {
    x: MARGIN_X,
    y,
    size: 11,
    font: fontBold,
    color: TEXT_DARK,
  });
  y -= 14;

  page.drawRectangle({
    x: MARGIN_X,
    y: y - 20,
    width: CONTENT_WIDTH,
    height: 20,
    color: TEXT_DARK,
  });
  page.drawText("Project Title", { x: MARGIN_X + 10, y: y - 13, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("Score", { x: MARGIN_X + 330, y: y - 13, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("Approved Date", { x: MARGIN_X + 405, y: y - 13, size: 8.5, font: fontBold, color: rgb(1, 1, 1) });
  y -= 20;

  if (data.approvedProjects.length === 0) {
    page.drawText("No approved projects recorded yet.", {
      x: MARGIN_X + 10,
      y: y - 16,
      size: 8.5,
      font: fontRegular,
      color: TEXT_MUTED,
    });
    y -= 24;
  } else {
    for (const proj of data.approvedProjects.slice(0, 12)) {
      page.drawRectangle({
        x: MARGIN_X,
        y: y - 20,
        width: CONTENT_WIDTH,
        height: 20,
        borderColor: BORDER_LIGHT,
        borderWidth: 0.6,
      });
      page.drawText(proj.title.slice(0, 56), { x: MARGIN_X + 10, y: y - 13, size: 8.5, font: fontRegular, color: TEXT_DARK });
      page.drawText(proj.score !== null ? `${proj.score}/100` : "Approved", { x: MARGIN_X + 330, y: y - 13, size: 8.5, font: fontBold, color: BRAND_GREEN });
      page.drawText(proj.approvedDate, { x: MARGIN_X + 405, y: y - 13, size: 8.5, font: fontRegular, color: TEXT_MUTED });
      y -= 20;
    }
  }

  // Final Assessment Result (if applicable)
  if (data.assessmentSummary) {
    y -= 22;
    page.drawText("Final Assessment Result", {
      x: MARGIN_X,
      y,
      size: 11,
      font: fontBold,
      color: TEXT_DARK,
    });
    y -= 16;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - 42,
      width: CONTENT_WIDTH,
      height: 42,
      color: ROW_TINT,
      borderColor: BORDER_LIGHT,
      borderWidth: 1,
    });
    page.drawText(`Assessment: ${data.assessmentSummary.title}`, {
      x: MARGIN_X + 12,
      y: y - 16,
      size: 9,
      font: fontBold,
      color: TEXT_DARK,
    });
    page.drawText(
      `Attempt #${data.assessmentSummary.attemptNumber}  |  Score: ${data.assessmentSummary.percentage ?? 0}%  |  Outcome: ${data.assessmentSummary.passed ? "PASSED" : "NOT PASSED"}`,
      {
        x: MARGIN_X + 12,
        y: y - 32,
        size: 8.5,
        font: fontRegular,
        color: data.assessmentSummary.passed ? BRAND_GREEN : BRAND_RED,
      }
    );
  }

  // Footer
  page.drawText(`${data.companyName} · ${data.website} · Internal Program Completion Summary (Not an Official Certificate)`, {
    x: MARGIN_X,
    y: 34,
    size: 7.5,
    font: fontRegular,
    color: TEXT_MUTED,
  });

  return pdfDoc.save();
}
