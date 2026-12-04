import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { createNotification } from "@/lib/auth/session";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  if (code) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      if (isSupabaseAdminConfigured()) {
        const admin = createAdminSupabaseClient();
        await admin
          .from("profiles")
          .update({
            email_verified_at: data.user.email_confirmed_at || new Date().toISOString(),
            last_login_at: new Date().toISOString(),
          })
          .eq("id", data.user.id);

        await createNotification({
          userId: data.user.id,
          eventType: "email_verified",
          title: "Email Verified",
          message: "Your account email is verified. You can now apply for programs.",
          linkUrl: "/dashboard/explore",
        });

        const { data: prof } = await admin
          .from("profiles")
          .select("account_type")
          .eq("id", data.user.id)
          .maybeSingle();

        if (prof?.account_type === "admin" && !safeNext.startsWith("/admin")) {
          return NextResponse.redirect(`${origin}/admin`);
        }
      }

      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
