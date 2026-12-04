import { NextResponse } from "next/server";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getOfferLetterPdfBuffer } from "@/services/offer-letter-service";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "students.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const inline = searchParams.get("inline") === "1";

  const admin = createAdminSupabaseClient();
  const { data: letter } = await admin
    .from("offer_letters")
    .select("id, intern_id, reference_number")
    .eq("id", id)
    .maybeSingle();

  if (!letter) {
    return NextResponse.json({ error: "Offer letter not found" }, { status: 404 });
  }

  const pdfBuffer = await getOfferLetterPdfBuffer(id);
  const filename = `Triwiilow_Offer_Letter_${letter.intern_id}.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
