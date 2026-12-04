import { NextResponse } from "next/server";
import { assertActiveInternApi } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateCertificatePdfBuffer } from "@/lib/certificate-pdf";
import { getClientIpHash } from "@/lib/rate-limit";
import { logInternActivity } from "@/services/authorized-intern-service";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const url = new URL(request.url);
  const inlinePreview = url.searchParams.get("preview") === "1";

  const admin = createAdminSupabaseClient();

  const { data: cert } = await admin
    .from("certificates")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!cert) {
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }

  const isAdmin = auth.ctx.profile.account_type === "admin";
  if (!isAdmin && cert.student_id !== auth.ctx.userId) {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  if (!["issued", "reissued"].includes(cert.status)) {
    return NextResponse.json(
      { error: `Certificate cannot be downloaded while status is ${cert.status}.` },
      { status: 400 }
    );
  }

  const { data: authIntern } = await admin
    .from("authorized_interns")
    .select("id, intern_id")
    .eq("user_id", cert.student_id)
    .maybeSingle();

  const { data: eventRow } = await admin
    .from("certificate_download_events")
    .insert({
      certificate_id: cert.id,
      authorized_intern_id: authIntern?.id ?? null,
      user_id: auth.ctx.userId,
      intern_id: authIntern?.intern_id ?? null,
      actor_type: isAdmin ? "admin" : "intern",
      status: "requested",
      ip_hash: getClientIpHash(request.headers),
      user_agent: request.headers.get("user-agent")?.slice(0, 240) ?? null,
    })
    .select("id")
    .single();

  try {
    let pdfBuffer: Buffer;
    if (cert.storage_path) {
      const { data: fileBlob, error: dlErr } = await admin.storage
        .from("certificates")
        .download(cert.storage_path);
      if (!dlErr && fileBlob) {
        pdfBuffer = Buffer.from(await fileBlob.arrayBuffer());
      } else {
        pdfBuffer = await generateCertificatePdfBuffer(cert);
      }
    } else {
      pdfBuffer = await generateCertificatePdfBuffer(cert);
    }

    const nowIso = new Date().toISOString();

    if (eventRow?.id) {
      await admin
        .from("certificate_download_events")
        .update({
          status: "served",
          completed_at: nowIso,
        })
        .eq("id", eventRow.id);
    }

    // Only intern-originated downloads update intern download metrics & activity
    if (!isAdmin) {
      await admin
        .from("certificates")
        .update({
          intern_download_count: (cert.intern_download_count ?? 0) + 1,
          first_intern_download_at: cert.first_intern_download_at ?? nowIso,
          last_intern_download_at: nowIso,
        })
        .eq("id", cert.id);

      if (authIntern?.id) {
        await logInternActivity({
          authorizedInternId: authIntern.id,
          userId: auth.ctx.userId,
          internId: authIntern.intern_id,
          eventType: "certificate_download_served",
          title: "Certificate PDF response served",
          description: `Credential ${cert.certificate_reference || cert.verification_id} PDF bytes served by server.`,
          actorId: auth.ctx.userId,
          actorType: "intern",
          metadata: {
            certificate_id: cert.id,
            certificate_reference: cert.certificate_reference,
            verification_id: cert.verification_id,
          },
        });
      }
    }

    const filename = `${cert.certificate_reference || cert.verification_id}.pdf`;
    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${inlinePreview ? "inline" : "attachment"}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err: unknown) {
    if (eventRow?.id) {
      await admin
        .from("certificate_download_events")
        .update({
          status: "failed",
          error_message: err instanceof Error ? err.message : "PDF retrieval failed",
        })
        .eq("id", eventRow.id);
    }
    return NextResponse.json({ error: "Failed to serve certificate PDF." }, { status: 500 });
  }
}
