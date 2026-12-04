import { NextResponse } from "next/server";
import { assertApiPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const auth = await assertApiPermission("audit.view");
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const eventType = searchParams.get("eventType")?.trim() ?? "";
  const actorType = searchParams.get("actorType")?.trim() ?? "";
  const q = searchParams.get("q")?.trim().toLowerCase() ?? "";

  const admin = createAdminSupabaseClient();

  let internQuery = admin
    .from("intern_activity_logs")
    .select("*, intern:authorized_interns(full_name, email, intern_id)")
    .order("created_at", { ascending: false })
    .limit(150);

  if (eventType && eventType !== "all") {
    internQuery = internQuery.eq("event_type", eventType);
  }
  if (actorType && actorType !== "all") {
    internQuery = internQuery.eq("actor_type", actorType);
  }

  const [{ data: internLogs, error: internErr }, { data: auditLogs, error: auditErr }] =
    await Promise.all([
      internQuery,
      admin
        .from("audit_logs")
        .select("*, actor:profiles!audit_logs_actor_id_fkey(full_name, email)")
        .order("created_at", { ascending: false })
        .limit(120),
    ]);

  if (internErr || auditErr) {
    return NextResponse.json(
      { error: internErr?.message || auditErr?.message || "Failed to load activity." },
      { status: 500 }
    );
  }

  const filteredInternLogs = (internLogs ?? []).filter((row) => {
    if (!q) return true;
    const internObj = Array.isArray(row.intern) ? row.intern[0] : row.intern;
    return (
      String(row.title ?? "").toLowerCase().includes(q) ||
      String(row.description ?? "").toLowerCase().includes(q) ||
      String(row.intern_id ?? "").toLowerCase().includes(q) ||
      String((internObj as { full_name?: string; email?: string } | null)?.full_name ?? "")
        .toLowerCase()
        .includes(q) ||
      String((internObj as { email?: string } | null)?.email ?? "")
        .toLowerCase()
        .includes(q)
    );
  });

  return NextResponse.json({
    internActivity: filteredInternLogs,
    adminAuditLogs: auditLogs ?? [],
  });
}
