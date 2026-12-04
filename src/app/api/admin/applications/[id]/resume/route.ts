import { NextResponse } from "next/server";
import { assertApiPermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await assertApiPermission("applications.view");
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const { data: app } = await admin
    .from("applications")
    .select("resume_storage_path")
    .eq("id", id)
    .maybeSingle();

  if (!app?.resume_storage_path) {
    return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  }

  const { data: signed, error } = await admin.storage
    .from("resumes")
    .createSignedUrl(app.resume_storage_path, 120);

  if (error || !signed?.signedUrl) {
    return NextResponse.json({ error: "Could not create resume download link." }, { status: 500 });
  }

  return NextResponse.redirect(signed.signedUrl);
}
