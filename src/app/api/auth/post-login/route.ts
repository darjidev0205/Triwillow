import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const admin = createAdminSupabaseClient();

  if (ctx.profile.account_status === "suspended") {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
    return NextResponse.json({ error: "Account is suspended" }, { status: 403 });
  }

  if (ctx.profile.account_type === "admin") {
    await admin
      .from("profiles")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", ctx.userId);

    return NextResponse.json({
      accountType: "admin",
      redirectTo: "/admin/dashboard",
    });
  }

  // Strictly block unapproved student / OAuth accounts from accessing Intern Portal
  const { data: authorized } = await admin
    .from("authorized_interns")
    .select("id, authorization_status")
    .eq("user_id", ctx.userId)
    .maybeSingle();

  const isAuthorizedActive =
    authorized &&
    ["active", "invited", "approved"].includes(authorized.authorization_status);

  if (!isAuthorizedActive) {
    const supabase = await createServerSupabaseClient();
    await supabase.auth.signOut();
    return NextResponse.json(
      {
        error:
          "Portal access is restricted to administrator-approved intern accounts.",
      },
      { status: 403 }
    );
  }

  await admin
    .from("profiles")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", ctx.userId);

  return NextResponse.json({
    accountType: "student",
    redirectTo: "/intern/dashboard",
  });
}
