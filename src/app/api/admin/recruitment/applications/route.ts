import { NextResponse } from "next/server";
import { assertApiPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { sanitizeCsvCell } from "@/services/phase6-sheets-csv-service";
import {
  provisionInternAccountFromApplication,
  sendPaymentInvitationForApplication,
  transitionApplicationStatus,
  verifyManualPaymentAndRecord,
} from "@/services/phase6-recruitment-service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await assertApiPermission("enquiries.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(request.url);
  const search = (url.searchParams.get("search") || "").trim().toLowerCase();
  const status = url.searchParams.get("status") || "";
  const campaignId = url.searchParams.get("campaignId") || "";
  const domainId = url.searchParams.get("domainId") || "";
  const format = url.searchParams.get("format") || "json";

  const admin = createAdminSupabaseClient();
  const [{ data: apps }, { data: campaigns }, { data: domains }] = await Promise.all([
    admin
      .from("applications")
      .select(
        "*, campaign:recruitment_campaigns(id, name, fee_paise, payment_required), domain:domains(id, name)"
      )
      .order("created_at", { ascending: false })
      .limit(300),
    admin.from("recruitment_campaigns").select("id, name").order("name"),
    admin.from("domains").select("id, name").order("name"),
  ]);

  const filtered = (apps ?? []).filter((a) => {
    if (status && a.status !== status) return false;
    if (campaignId && a.campaign_id !== campaignId) return false;
    if (domainId && a.domain_id !== domainId) return false;
    if (search) {
      const hay = `${a.reference_id ?? ""} ${a.applicant_name ?? ""} ${a.applicant_email ?? ""} ${a.phone ?? ""} ${a.preferred_domain ?? ""}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  if (format === "csv") {
    const header = [
      "Reference",
      "Name",
      "Email",
      "Phone",
      "College",
      "Preferred Domain",
      "Status",
      "Payment Status",
      "Batch",
      "Applied At",
    ].join(",");

    const lines = filtered.map((a) =>
      [
        sanitizeCsvCell(a.reference_id || a.id),
        sanitizeCsvCell(a.applicant_name),
        sanitizeCsvCell(a.applicant_email),
        sanitizeCsvCell(a.phone),
        sanitizeCsvCell(a.college),
        sanitizeCsvCell(a.preferred_domain),
        sanitizeCsvCell(a.status),
        sanitizeCsvCell(a.payment_status),
        sanitizeCsvCell(a.assigned_batch),
        sanitizeCsvCell(String(a.created_at).slice(0, 10)),
      ].join(",")
    );

    return new NextResponse([header, ...lines].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="triwillo-applications.csv"',
      },
    });
  }

  return NextResponse.json({
    applications: filtered,
    campaigns: campaigns ?? [],
    domains: domains ?? [],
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
    if (action === "bulk_action" && Array.isArray(body.application_ids)) {
      const ids = body.application_ids.map(String).slice(0, 50);
      const bulkOp = String(body.bulk_op ?? "");
      const results: Array<{ id: string; ok: boolean; error?: string }> = [];

      for (const id of ids) {
        try {
          if (bulkOp === "shortlist") {
            await transitionApplicationStatus({
              applicationId: id,
              newStatus: "shortlisted",
              actorId: auth.ctx.userId,
              reason: "Bulk shortlist",
            });
          } else if (bulkOp === "approve") {
            await transitionApplicationStatus({
              applicationId: id,
              newStatus: "approved",
              actorId: auth.ctx.userId,
              reason: "Bulk approval",
            });
          } else if (bulkOp === "send_payment_invite") {
            await sendPaymentInvitationForApplication({
              applicationId: id,
              actorId: auth.ctx.userId,
            });
          } else if (bulkOp === "provision") {
            await provisionInternAccountFromApplication({
              applicationId: id,
              actorId: auth.ctx.userId,
            });
          } else {
            throw new Error("Unsupported bulk operation");
          }
          results.push({ id, ok: true });
        } catch (err: unknown) {
          results.push({
            id,
            ok: false,
            error: err instanceof Error ? err.message : "Failed",
          });
        }
      }

      return NextResponse.json({ results });
    }

    const applicationId = String(body.application_id ?? "");
    if (!applicationId) {
      return NextResponse.json({ error: "application_id is required." }, { status: 400 });
    }

    if (["shortlist", "approve", "reject", "waitlist"].includes(action)) {
      const statusMap: Record<string, string> = {
        shortlist: "shortlisted",
        approve: "approved",
        reject: "rejected",
        waitlist: "waitlisted",
      };
      const updated = await transitionApplicationStatus({
        applicationId,
        newStatus: statusMap[action],
        actorId: auth.ctx.userId,
        reason: body.reason ? String(body.reason) : undefined,
        updates: {
          ...(body.domain_id ? { domain_id: String(body.domain_id) } : {}),
          ...(body.assigned_batch ? { assigned_batch: String(body.assigned_batch) } : {}),
          ...(body.assigned_duration_days
            ? { assigned_duration_days: Number(body.assigned_duration_days) }
            : {}),
          reviewer_id: auth.ctx.userId,
          reviewed_at: new Date().toISOString(),
        },
      });
      return NextResponse.json({ application: updated });
    }

    if (action === "add_note" && body.note) {
      const { data: note, error } = await admin
        .from("candidate_notes")
        .insert({
          application_id: applicationId,
          author_id: auth.ctx.userId,
          note: String(body.note).trim(),
        })
        .select("*")
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ note });
    }

    if (action === "send_payment_invite") {
      const out = await sendPaymentInvitationForApplication({
        applicationId,
        actorId: auth.ctx.userId,
        paymentMode: body.payment_mode,
      });
      return NextResponse.json(out);
    }

    if (action === "verify_manual_payment") {
      const tx = await verifyManualPaymentAndRecord({
        applicationId,
        actorId: auth.ctx.userId,
        amountPaise: Math.max(0, Number(body.amount_paise || 0)),
        method: body.method === "manual_bank" ? "manual_bank" : "manual_upi",
        utrReference: String(body.utr_reference || ""),
        note: body.note ? String(body.note) : undefined,
      });
      return NextResponse.json({ transaction: tx });
    }

    if (action === "provision") {
      const out = await provisionInternAccountFromApplication({
        applicationId,
        actorId: auth.ctx.userId,
      });
      return NextResponse.json(out);
    }

    return NextResponse.json({ error: "Unsupported application action." }, { status: 400 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Operation failed" },
      { status: 400 }
    );
  }
}
