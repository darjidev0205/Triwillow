import { NextResponse } from "next/server";
import { assertApiPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  executeCandidateImport,
  fetchGoogleSheetRows,
  inferDefaultMappings,
  isGoogleSheetsConfigured,
  parseCsvText,
  previewCandidateImport,
} from "@/services/phase6-sheets-csv-service";

export const runtime = "nodejs";

export async function GET() {
  const auth = await assertApiPermission("enquiries.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createAdminSupabaseClient();
  const [{ data: integrations }, { data: jobs }, { data: campaigns }] = await Promise.all([
    admin
      .from("google_sheet_integrations")
      .select("*, campaign:recruitment_campaigns(id, name)")
      .order("created_at", { ascending: false }),
    admin
      .from("application_import_jobs")
      .select("*, campaign:recruitment_campaigns(name)")
      .order("created_at", { ascending: false })
      .limit(40),
    admin.from("recruitment_campaigns").select("id, name").order("created_at", { ascending: false }),
  ]);

  return NextResponse.json({
    sheetsConfigured: isGoogleSheetsConfigured(),
    serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || null,
    integrations: integrations ?? [],
    jobs: jobs ?? [],
    campaigns: campaigns ?? [],
  });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("enquiries.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const action = String(body.action ?? "");
  const admin = createAdminSupabaseClient();

  try {
    if (action === "save_integration") {
      const spreadsheetId = String(body.spreadsheet_id ?? "").trim();
      const worksheetName = String(body.worksheet_name || "Form Responses 1").trim();
      const campaignId = body.campaign_id ? String(body.campaign_id) : null;
      if (!spreadsheetId) {
        return NextResponse.json({ error: "Spreadsheet ID is required." }, { status: 400 });
      }
      const { data: saved, error } = await admin
        .from("google_sheet_integrations")
        .insert({
          campaign_id: campaignId,
          spreadsheet_id: spreadsheetId,
          worksheet_name: worksheetName,
          sync_interval_minutes: Math.max(5, Number(body.sync_interval_minutes || 60)),
          connection_status: "configured",
          created_by: auth.ctx.userId,
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ integration: saved });
    }

    if (action === "disconnect_integration" && body.integration_id) {
      await admin
        .from("google_sheet_integrations")
        .update({ is_active: false, connection_status: "disconnected" })
        .eq("id", String(body.integration_id));
      return NextResponse.json({ disconnected: true });
    }

    if (action === "test_sheets" || action === "preview_sheets" || action === "sync_sheets") {
      const spreadsheetId = String(body.spreadsheet_id ?? "").trim();
      const worksheetName = String(body.worksheet_name || "Form Responses 1").trim();
      const { headers, rows } = await fetchGoogleSheetRows(spreadsheetId, worksheetName);
      const mappings = body.mappings || inferDefaultMappings(headers);

      if (action === "test_sheets") {
        if (body.integration_id) {
          await admin
            .from("google_sheet_integrations")
            .update({ connection_status: "connected", last_error: null })
            .eq("id", String(body.integration_id));
        }
        return NextResponse.json({
          connected: true,
          headers,
          rowCount: rows.length,
          inferredMappings: mappings,
        });
      }

      const campaignId = String(body.campaign_id ?? "");
      if (!campaignId) {
        return NextResponse.json({ error: "Select a target recruitment campaign." }, { status: 400 });
      }

      if (action === "preview_sheets") {
        const preview = await previewCandidateImport({ campaignId, rows, mappings });
        return NextResponse.json({ headers, mappings, preview });
      }

      const result = await executeCandidateImport({
        campaignId,
        integrationId: body.integration_id ? String(body.integration_id) : null,
        sourceType: "google_sheets",
        triggerMode: "manual",
        actorId: auth.ctx.userId,
        rows,
        mappings,
      });
      return NextResponse.json({ result });
    }

    if (action === "preview_csv" || action === "import_csv") {
      const csvText = String(body.csv_text ?? "");
      const campaignId = String(body.campaign_id ?? "");
      if (!csvText.trim() || !campaignId) {
        return NextResponse.json(
          { error: "CSV content and target campaign are required." },
          { status: 400 }
        );
      }

      const { headers, rows } = parseCsvText(csvText);
      const mappings = body.mappings || inferDefaultMappings(headers);

      if (action === "preview_csv") {
        const preview = await previewCandidateImport({ campaignId, rows, mappings });
        return NextResponse.json({ headers, mappings, preview });
      }

      const result = await executeCandidateImport({
        campaignId,
        sourceType: "csv_import",
        triggerMode: "manual",
        actorId: auth.ctx.userId,
        rows,
        mappings,
      });
      return NextResponse.json({ result });
    }

    return NextResponse.json({ error: "Unsupported import action." }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Import operation failed.";
    if (body.integration_id) {
      await admin
        .from("google_sheet_integrations")
        .update({
          connection_status: "error",
          last_failed_at: new Date().toISOString(),
          last_error: message.slice(0, 500),
        })
        .eq("id", String(body.integration_id));
    }
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
