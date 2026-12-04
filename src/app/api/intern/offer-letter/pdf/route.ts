import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getOfferLetterPdfBuffer } from "@/services/offer-letter-service";

export async function GET(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const inline = searchParams.get("inline") === "1";

  const admin = createAdminSupabaseClient();
  const { data: authIntern } = await admin
    .from("authorized_interns")
    .select("id, intern_id")
    .eq("user_id", ctx.userId)
    .maybeSingle();

  if (!authIntern) {
    return NextResponse.json({ error: "No authorized intern record found." }, { status: 403 });
  }

  const { data: letter } = await admin
    .from("offer_letters")
    .select("id, intern_id")
    .eq("authorized_intern_id", authIntern.id)
    .in("document_status", ["generated", "issued"])
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!letter) {
    return NextResponse.json({ error: "No issued offer letter found." }, { status: 404 });
  }

  const pdfBuffer = await getOfferLetterPdfBuffer(letter.id);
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
