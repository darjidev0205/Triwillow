import { NextResponse } from "next/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  executeCandidateImport,
  fetchGoogleSheetRows,
  inferDefaultMappings,
  isGoogleSheetsConfigured,
} from "@/services/phase6-sheets-csv-service";
import { processNotificationQueueBatch } from "@/services/phase6-recruitment-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") || "";
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const admin = createAdminSupabaseClient();
  const syncResults: Array<Record<string, unknown>> = [];

  if (isGoogleSheetsConfigured()) {
    const { data: integrations } = await admin
      .from("google_sheet_integrations")
      .select("*")
      .eq("is_active", true);

    for (const integ of integrations ?? []) {
      if (!integ.campaign_id) continue;
      try {
        const { headers, rows } = await fetchGoogleSheetRows(
          integ.spreadsheet_id,
          integ.worksheet_name
        );
        const mappings = inferDefaultMappings(headers);
        const out = await executeCandidateImport({
          campaignId: integ.campaign_id,
          integrationId: integ.id,
          sourceType: "google_sheets",
          triggerMode: "scheduled",
          actorId: null,
          rows,
          mappings,
        });
        syncResults.push({ integrationId: integ.id, ok: true, ...out });
      } catch (err: unknown) {
        syncResults.push({
          integrationId: integ.id,
          ok: false,
          error: err instanceof Error ? err.message : "Sync failed",
        });
      }
    }
  }

  const queue = await processNotificationQueueBatch(30);
  return NextResponse.json({ syncResults, queue });
}
