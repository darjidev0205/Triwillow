import { NextResponse } from "next/server";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateCertificatePdfBuffer } from "@/services/certificate-service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const { data: cert } = await admin
    .from("certificates")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!cert) return NextResponse.json({ error: "Certificate not found" }, { status: 404 });

  if (cert.student_id !== ctx.userId && !hasPermission(ctx, "certificates.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!["issued", "reissued", "revoked"].includes(cert.status)) {
    return NextResponse.json({ error: "Certificate has not been issued yet." }, { status: 400 });
  }

  const pdfBuffer = await generateCertificatePdfBuffer(cert);

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${cert.verification_id}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
