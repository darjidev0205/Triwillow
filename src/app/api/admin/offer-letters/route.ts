import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext, hasPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { generateOrGetOfferLetterForIntern } from "@/services/offer-letter-service";

const GenerateSchema = z.object({
  authorizedInternId: z.string().uuid(),
  forceReissue: z.boolean().optional().default(false),
  reason: z.string().max(300).optional(),
});

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "students.view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminSupabaseClient();
  const { data: letters, error } = await admin
    .from("offer_letters")
    .select("*, intern:authorized_interns(id, full_name, email, intern_id, batch_name, official_start_date, scheduled_end_date, program_duration_days, domain:domains(id, name, accent_color))")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ offerLetters: letters ?? [] });
}

export async function POST(req: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!hasPermission(ctx, "students.manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = GenerateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const result = await generateOrGetOfferLetterForIntern({
    authorizedInternId: parsed.data.authorizedInternId,
    actorId: ctx.userId,
    forceReissue: parsed.data.forceReissue,
    reason: parsed.data.reason,
  });

  return NextResponse.json({
    offerLetter: result.offerLetter,
    reused: result.reused,
  });
}
