import { NextResponse } from "next/server";
import { assertApiPermission, writeAuditLog } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const auth = await assertApiPermission("enquiries.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format");
  const admin = createAdminSupabaseClient();

  const { data } = await admin
    .from("service_enquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (format === "csv") {
    const header = [
      "Reference ID",
      "Full Name",
      "Company",
      "Email",
      "Phone",
      "Service",
      "Budget",
      "Timeline",
      "Status",
      "Created At",
    ].join(",");

    const escape = (val: unknown) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = (data ?? []).map((e) =>
      [
        e.reference_id,
        e.full_name,
        e.company_name,
        e.email,
        e.phone,
        e.service_name,
        e.estimated_budget,
        e.expected_timeline,
        e.status,
        e.created_at,
      ]
        .map(escape)
        .join(",")
    );

    return new NextResponse([header, ...rows].join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="enquiries.csv"',
      },
    });
  }

  return NextResponse.json({ enquiries: data ?? [] });
}

export async function PATCH(request: Request) {
  const auth = await assertApiPermission("enquiries.manage");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { enquiry_id, status, assigned_to, note } = await request.json();
  if (!enquiry_id) return NextResponse.json({ error: "enquiry_id required" }, { status: 400 });

  const admin = createAdminSupabaseClient();

  if (note) {
    await admin.from("client_notes").insert({
      enquiry_id,
      author_id: auth.ctx.userId,
      note,
    });
  }

  const updates: Record<string, unknown> = {};
  if (status) updates.status = status;
  if (assigned_to !== undefined) updates.assigned_to = assigned_to || null;

  if (Object.keys(updates).length > 0) {
    await admin.from("service_enquiries").update(updates).eq("id", enquiry_id);
  }

  await writeAuditLog({
    actorId: auth.ctx.userId,
    action: "enquiry.updated",
    entityType: "service_enquiry",
    entityId: enquiry_id,
    updatedValues: { ...updates, addedNote: Boolean(note) },
  });

  return NextResponse.json({ ok: true });
}
