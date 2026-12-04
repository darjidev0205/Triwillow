import { NextResponse } from "next/server";

export const runtime = "nodejs";
import { z } from "zod";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { voidOfferLetter } from "@/services/offer-letter-service";
import { sendAuthorizedInternInvite } from "@/services/authorized-intern-service";

const ActionSchema = z.object({
  action: z.enum(["void", "resend_email"]),
  reason: z.string().max(300).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "students.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const admin = createAdminSupabaseClient();
  const [{ data: versions }, { data: events }] = await Promise.all([
    admin
      .from("offer_letter_versions")
      .select("*")
      .eq("offer_letter_id", id)
      .order("version_number", { ascending: false }),
    admin
      .from("offer_letter_events")
      .select("*")
      .eq("offer_letter_id", id)
      .order("created_at", { ascending: false }),
  ]);

  return NextResponse.json({ versions: versions ?? [], events: events ?? [] });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "students.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const { id } = await context.params;
  const admin = createAdminSupabaseClient();
  const { data: letter } = await admin
    .from("offer_letters")
    .select("id, authorized_intern_id")
    .eq("id", id)
    .maybeSingle();

  if (!letter) {
    return NextResponse.json({ error: "Offer letter not found" }, { status: 404 });
  }

  if (parsed.data.action === "void") {
    const voided = await voidOfferLetter(
      id,
      ctx.userId,
      parsed.data.reason || "Voided by administrator"
    );
    return NextResponse.json({ offerLetter: voided });
  }

  const origin = req.headers.get("origin") || new URL(req.url).origin;
  const result = await sendAuthorizedInternInvite({
    authorizedInternId: letter.authorized_intern_id,
    actorId: ctx.userId,
    origin,
    isResend: true,
  });

  return NextResponse.json(result);
}
