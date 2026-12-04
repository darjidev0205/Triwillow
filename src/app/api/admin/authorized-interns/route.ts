import { NextResponse } from "next/server";

export const runtime = "nodejs";
import { assertApiPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createAuthorizedInternSchema } from "@/validators/intern-phase1";
import { createAuthorizedIntern } from "@/services/authorized-intern-service";

export async function GET(request: Request) {
  const auth = await assertApiPermission("students.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";
  const status = searchParams.get("status")?.trim() ?? "";
  const domainId = searchParams.get("domainId")?.trim() ?? "";
  const paymentStatus = searchParams.get("paymentStatus")?.trim() ?? "";
  const batch = searchParams.get("batch")?.trim() ?? "";
  const fromDate = searchParams.get("fromDate")?.trim() ?? "";
  const toDate = searchParams.get("toDate")?.trim() ?? "";
  const format = searchParams.get("format")?.trim() ?? "json";

  const admin = createAdminSupabaseClient();
  let query = admin
    .from("authorized_interns")
    .select("*, domain:domains(id, name, slug, accent_color)")
    .order("created_at", { ascending: false })
    .limit(500);

  if (status && status !== "all") {
    query = query.eq("authorization_status", status);
  }
  if (domainId && domainId !== "all") {
    query = query.eq("assigned_domain_id", domainId);
  }
  if (paymentStatus && paymentStatus !== "all") {
    query = query.eq("payment_status", paymentStatus);
  }
  if (batch && batch !== "all") {
    query = query.eq("batch_name", batch);
  }
  if (fromDate) {
    query = query.gte("official_start_date", fromDate);
  }
  if (toDate) {
    query = query.lte("official_start_date", toDate);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = (data ?? []).filter((row) => {
    if (!q) return true;
    const domainObj = Array.isArray(row.domain) ? row.domain[0] : row.domain;
    const domainName = String((domainObj as { name?: string } | null)?.name ?? "").toLowerCase();
    return (
      String(row.full_name ?? "").toLowerCase().includes(q) ||
      String(row.email ?? "").toLowerCase().includes(q) ||
      String(row.intern_id ?? "").toLowerCase().includes(q) ||
      String(row.batch_name ?? "").toLowerCase().includes(q) ||
      domainName.includes(q)
    );
  });

  if (format === "csv") {
    const header = [
      "Intern ID",
      "Full Name",
      "Email",
      "Phone",
      "Domain",
      "Batch",
      "Duration (Days)",
      "Start Date",
      "End Date",
      "Authorization Status",
      "Payment Status",
      "Invitation Status",
      "Google Form Ref",
      "Activated At",
      "Last Login At",
    ];
    const escapeCsv = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      header.join(","),
      ...rows.map((r) => {
        const domainObj = Array.isArray(r.domain) ? r.domain[0] : r.domain;
        const domainName = (domainObj as { name?: string } | null)?.name ?? "";
        return [
          r.intern_id,
          r.full_name,
          r.email,
          r.phone,
          domainName,
          r.batch_name,
          r.program_duration_days,
          r.official_start_date,
          r.scheduled_end_date,
          r.authorization_status,
          r.payment_status,
          r.invitation_status,
          r.google_form_reference_id,
          r.activated_at,
          r.last_login_at,
        ]
          .map(escapeCsv)
          .join(",");
      }),
    ];

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="triwiilow-authorized-interns-${new Date()
          .toISOString()
          .slice(0, 10)}.csv"`,
      },
    });
  }

  return NextResponse.json({ interns: rows });
}

export async function POST(request: Request) {
  const auth = await assertApiPermission("students.manage");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const parsed = createAuthorizedInternSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid intern authorization payload." },
        { status: 400 }
      );
    }

    const origin = new URL(request.url).origin;
    const result = await createAuthorizedIntern(parsed.data, auth.ctx.userId, origin);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const status = (err as { status?: number })?.status ?? 500;
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create candidate record." },
      { status }
    );
  }
}
