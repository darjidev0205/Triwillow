import "server-only";
import crypto from "crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { writeAuditLog } from "@/lib/auth/session";

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function parseCsvText(csvText: string): {
  headers: string[];
  rows: Array<Record<string, string>>;
} {
  const clean = csvText.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let currentField = "";
  let currentRow: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\r" && next === "\n") {
      currentRow.push(currentField.trim());
      records.push(currentRow);
      currentRow = [];
      currentField = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      currentRow.push(currentField.trim());
      records.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    records.push(currentRow);
  }

  const nonEmpty = records.filter((r) => r.some((cell) => cell.length > 0));
  if (nonEmpty.length === 0) return { headers: [], rows: [] };

  const headers = nonEmpty[0];
  const rows = nonEmpty.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? "";
    });
    return obj;
  });

  return { headers, rows };
}

export function isGoogleSheetsConfigured(): boolean {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;
  return Boolean(
    email &&
      key &&
      email.includes("@") &&
      key.includes("BEGIN PRIVATE KEY") &&
      !key.includes("YOUR_PRIVATE_KEY")
  );
}

async function getGoogleAccessToken(): Promise<string> {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;
  if (!email || !rawKey || !isGoogleSheetsConfigured()) {
    throw new Error(
      "Google Service Account credentials (GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY) are not configured."
    );
  }

  const privateKey = rawKey.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claim = Buffer.from(
    JSON.stringify({
      iss: email,
      scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    })
  ).toString("base64url");

  const unsigned = `${header}.${claim}`;
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(unsigned);
  const signature = sign.sign(privateKey, "base64url");
  const jwt = `${unsigned}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || "Failed to obtain Google OAuth token.");
  }
  return String(tokenData.access_token);
}

export async function fetchGoogleSheetRows(
  spreadsheetId: string,
  worksheetName: string
): Promise<{ headers: string[]; rows: Array<Record<string, string>> }> {
  const token = await getGoogleAccessToken();
  const range = encodeURIComponent(worksheetName || "Form Responses 1");
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || "Failed to read Google Sheet.");
  }

  const values = (data.values || []) as string[][];
  if (values.length === 0) return { headers: [], rows: [] };

  const headers = values[0].map((h) => String(h).trim());
  const rows = values.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = String(r[idx] ?? "").trim();
    });
    return obj;
  });

  return { headers, rows };
}

export function inferDefaultMappings(headers: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const h of headers) {
    const l = h.toLowerCase();
    if (l.includes("email")) map[h] = "candidate_email";
    else if (l.includes("full name") || l === "name" || l.includes("candidate name"))
      map[h] = "candidate_name";
    else if (l.includes("phone") || l.includes("mobile") || l.includes("whatsapp"))
      map[h] = "phone";
    else if (l.includes("college") || l.includes("university")) map[h] = "college";
    else if (l.includes("course") || l.includes("degree")) map[h] = "course";
    else if (l.includes("semester")) map[h] = "semester";
    else if (l.includes("graduation") || l.includes("year")) map[h] = "graduation_year";
    else if (l.includes("alternative") && l.includes("domain")) map[h] = "alternative_domain";
    else if (l.includes("domain") || l.includes("track")) map[h] = "preferred_domain";
    else if (l.includes("skill")) map[h] = "technical_skills";
    else if (l.includes("linkedin")) map[h] = "linkedin_url";
    else if (l.includes("github")) map[h] = "github_url";
    else if (l.includes("resume") || l.includes("cv")) map[h] = "resume_url";
    else if (l.includes("duration")) map[h] = "duration_preference";
    else if (l.includes("why") || l.includes("motivation")) map[h] = "motivation";
    else if (l.includes("privacy") || l.includes("consent")) map[h] = "privacy_consent";
    else if (l.includes("terms") || l.includes("fee")) map[h] = "terms_acknowledged";
  }
  return map;
}

export interface PreviewCandidateRow {
  rowNumber: number;
  candidate_name: string;
  candidate_email: string;
  phone: string;
  preferred_domain: string;
  matchedDomainId: string | null;
  status: "valid" | "duplicate" | "invalid";
  issues: string[];
  mapped: Record<string, string>;
  raw: Record<string, string>;
  responseHash: string;
}

export async function previewCandidateImport(params: {
  campaignId: string;
  rows: Array<Record<string, string>>;
  mappings: Record<string, string>;
}) {
  const admin = createAdminSupabaseClient();
  const [{ data: domains }, { data: existingApps }, { data: existingInterns }] = await Promise.all([
    admin.from("domains").select("id, name, slug"),
    admin
      .from("applications")
      .select("id, applicant_email, source_response_hash")
      .eq("campaign_id", params.campaignId),
    admin.from("authorized_interns").select("email, intern_id"),
  ]);

  const domainLookup = new Map<string, string>();
  for (const d of domains ?? []) {
    domainLookup.set(d.name.toLowerCase(), d.id);
    domainLookup.set(d.slug.toLowerCase(), d.id);
  }

  const seenEmailsInCampaign = new Set(
    (existingApps ?? []).map((a) => (a.applicant_email || "").toLowerCase()).filter(Boolean)
  );
  const seenHashes = new Set(
    (existingApps ?? []).map((a) => a.source_response_hash).filter(Boolean)
  );
  const internEmails = new Set(
    (existingInterns ?? []).map((i) => (i.email || "").toLowerCase()).filter(Boolean)
  );
  const seenInBatch = new Set<string>();

  const previewRows: PreviewCandidateRow[] = params.rows.map((raw, idx) => {
    const mapped: Record<string, string> = {};
    for (const [col, target] of Object.entries(params.mappings)) {
      if (target && raw[col] !== undefined) {
        mapped[target] = raw[col];
      }
    }

    const email = (mapped.candidate_email || "").trim().toLowerCase();
    const name = (mapped.candidate_name || "").trim();
    const phone = (mapped.phone || "").trim();
    const prefDomain = (mapped.preferred_domain || "").trim();
    const matchedDomainId = domainLookup.get(prefDomain.toLowerCase()) ?? null;

    const hashInput = JSON.stringify({ email, name, prefDomain, raw });
    const responseHash = crypto.createHash("sha256").update(hashInput).digest("hex");

    const issues: string[] = [];
    if (!name) issues.push("Missing candidate name");
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      issues.push("Invalid or missing email address");
    }
    if (prefDomain && !matchedDomainId) {
      issues.push(`Unrecognized domain "${prefDomain}" (can assign manually)`);
    }

    let status: PreviewCandidateRow["status"] = "valid";
    if (issues.some((i) => i.includes("Missing candidate") || i.includes("Invalid or missing email"))) {
      status = "invalid";
    } else if (
      seenHashes.has(responseHash) ||
      seenEmailsInCampaign.has(email) ||
      seenInBatch.has(email)
    ) {
      status = "duplicate";
      issues.push("Duplicate application in this campaign/batch");
    } else if (internEmails.has(email)) {
      issues.push("Existing intern account (will reuse Intern ID if provisioned)");
    }

    if (email) seenInBatch.add(email);

    return {
      rowNumber: idx + 2,
      candidate_name: name,
      candidate_email: email,
      phone,
      preferred_domain: prefDomain,
      matchedDomainId,
      status,
      issues,
      mapped,
      raw,
      responseHash,
    };
  });

  return {
    totalRows: previewRows.length,
    validCount: previewRows.filter((r) => r.status === "valid").length,
    duplicateCount: previewRows.filter((r) => r.status === "duplicate").length,
    invalidCount: previewRows.filter((r) => r.status === "invalid").length,
    rows: previewRows,
  };
}

export async function executeCandidateImport(params: {
  campaignId: string;
  integrationId?: string | null;
  sourceType: "google_sheets" | "csv_import";
  triggerMode: "manual" | "scheduled";
  actorId: string | null;
  rows: Array<Record<string, string>>;
  mappings: Record<string, string>;
}) {
  const admin = createAdminSupabaseClient();
  const preview = await previewCandidateImport({
    campaignId: params.campaignId,
    rows: params.rows,
    mappings: params.mappings,
  });

  const { data: job } = await admin
    .from("application_import_jobs")
    .insert({
      integration_id: params.integrationId ?? null,
      campaign_id: params.campaignId,
      source_type: params.sourceType,
      trigger_mode: params.triggerMode,
      total_rows: preview.totalRows,
      status: "running",
      triggered_by: params.actorId,
    })
    .select("*")
    .single();

  let imported = 0;
  let skippedDupes = 0;
  let errors = 0;

  for (const row of preview.rows) {
    if (row.status === "duplicate") {
      skippedDupes++;
      continue;
    }
    if (row.status === "invalid") {
      errors++;
      if (job?.id) {
        await admin.from("application_import_errors").insert({
          job_id: job.id,
          row_number: row.rowNumber,
          candidate_email: row.candidate_email || null,
          error_reason: row.issues.join("; "),
          raw_row: row.raw,
        });
      }
      continue;
    }

    const refId = `TRW-APP-${new Date().getUTCFullYear()}-${crypto.randomInt(100000, 999999)}`;
    const { data: app, error: appErr } = await admin
      .from("applications")
      .insert({
        campaign_id: params.campaignId,
        reference_id: refId,
        applicant_name: row.candidate_name,
        applicant_email: row.candidate_email,
        phone: row.phone || null,
        college: row.mapped.college || null,
        course: row.mapped.course || null,
        semester: row.mapped.semester || null,
        graduation_year: row.mapped.graduation_year || null,
        preferred_domain: row.preferred_domain || null,
        alternative_domain: row.mapped.alternative_domain || null,
        technical_skills: row.mapped.technical_skills || null,
        linkedin_url: row.mapped.linkedin_url || null,
        github_url: row.mapped.github_url || null,
        resume_url: row.mapped.resume_url || null,
        duration_preference: row.mapped.duration_preference || null,
        motivation: row.mapped.motivation || null,
        privacy_consent: ["yes", "true", "1", "agree"].includes(
          (row.mapped.privacy_consent || "yes").toLowerCase()
        ),
        terms_acknowledged: ["yes", "true", "1", "agree"].includes(
          (row.mapped.terms_acknowledged || "yes").toLowerCase()
        ),
        domain_id: row.matchedDomainId,
        status: "new_application",
        payment_status: "not_required",
        source_type: params.sourceType,
        source_response_hash: row.responseHash,
        raw_payload: row.raw,
      })
      .select("id")
      .single();

    if (appErr || !app) {
      errors++;
      if (job?.id) {
        await admin.from("application_import_errors").insert({
          job_id: job.id,
          row_number: row.rowNumber,
          candidate_email: row.candidate_email,
          error_reason: appErr?.message || "Failed to insert application",
          raw_row: row.raw,
        });
      }
      continue;
    }

    await Promise.all([
      admin.from("external_form_responses").upsert(
        {
          campaign_id: params.campaignId,
          application_id: app.id,
          source_type: params.sourceType,
          source_response_hash: row.responseHash,
          raw_payload: row.raw,
        },
        { onConflict: "campaign_id,source_response_hash" }
      ),
      admin.from("application_status_history").insert({
        application_id: app.id,
        previous_status: null,
        new_status: "new_application",
        changed_by: params.actorId,
        reason: `Imported via ${params.sourceType}`,
      }),
    ]);

    imported++;
  }

  if (job?.id) {
    await admin
      .from("application_import_jobs")
      .update({
        imported_count: imported,
        skipped_duplicate_count: skippedDupes,
        error_count: errors,
        status: "completed",
      })
      .eq("id", job.id);
  }

  if (params.integrationId) {
    await admin
      .from("google_sheet_integrations")
      .update({
        connection_status: "connected",
        last_synced_at: new Date().toISOString(),
        last_error: null,
        total_imported_count: imported,
        total_skipped_count: skippedDupes,
      })
      .eq("id", params.integrationId);
  }

  await writeAuditLog({
    actorId: params.actorId,
    action: "applications.imported",
    entityType: "application_import_job",
    entityId: job?.id ?? null,
    updatedValues: { imported, skippedDupes, errors, sourceType: params.sourceType },
  });

  return { jobId: job?.id, imported, skippedDupes, errors, totalRows: preview.totalRows };
}
