import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedContext, writeAuditLog } from "@/lib/auth/session";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const changePasswordSchema = z.object({
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Include an uppercase letter")
    .regex(/[0-9]/, "Include a number"),
});

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid password" },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const nowIso = new Date().toISOString();
  const admin = createAdminSupabaseClient();
  await admin
    .from("intern_profiles")
    .update({
      account_status: "active",
      activation_required: false,
      must_change_password: false,
      temp_password_expires_at: null,
      password_changed_at: nowIso,
      activated_at: nowIso,
    })
    .eq("user_id", ctx.userId);

  await writeAuditLog({
    actorId: ctx.userId,
    action: "intern.password_changed",
    entityType: "intern_profile",
    entityId: ctx.userId,
  });

  return NextResponse.json({ ok: true, redirectTo: "/dashboard" });
}
