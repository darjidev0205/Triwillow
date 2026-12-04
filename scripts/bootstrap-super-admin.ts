import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

/**
 * Idempotent Super Admin Bootstrap Script.
 * Creates or promotes the designated Super Admin account strictly from environment variables.
 * NEVER hardcodes or logs passwords.
 */
async function bootstrapSuperAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey || url.includes("your-project-ref")) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY."
    );
    process.exit(1);
  }

  const targetEmail = (
    process.env.ADMIN_BOOTSTRAP_EMAIL ||
    process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL ||
    "darjidev4350@gmail.com"
  )
    .trim()
    .toLowerCase();

  const targetName = (
    process.env.ADMIN_BOOTSTRAP_NAME ||
    process.env.BOOTSTRAP_SUPER_ADMIN_NAME ||
    "Dev Darji (Super Admin)"
  ).trim();

  const configuredPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim();

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let userId: string | undefined;
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .ilike("email", targetEmail)
    .maybeSingle();

  userId = existingProfile?.id;

  if (!userId) {
    const { data: usersList } = await supabase.auth.admin.listUsers({ page: 1, perPage: 500 });
    const matched = usersList?.users?.find(
      (u) => u.email?.toLowerCase() === targetEmail
    );
    if (matched) {
      userId = matched.id;
    }
  }

  if (!userId) {
    const initialPassword = configuredPassword || crypto.randomBytes(24).toString("base64url");
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email: targetEmail,
      password: initialPassword,
      email_confirm: true,
      user_metadata: {
        full_name: targetName,
        account_type: "admin",
        role: "super_admin",
      },
    });
    if (createError || !created.user) {
      throw new Error(`Unable to bootstrap auth user: ${createError?.message}`);
    }
    userId = created.user.id;
    console.log(
      `Created Super Admin auth user for ${targetEmail}.` +
        (configuredPassword
          ? " Password initialized from ADMIN_BOOTSTRAP_PASSWORD env."
          : " Use Forgot Password on /admin/login to set your permanent password.")
    );
  } else {
    const updatePayload: {
      email_confirm: boolean;
      user_metadata: Record<string, unknown>;
      password?: string;
    } = {
      email_confirm: true,
      user_metadata: {
        full_name: targetName,
        account_type: "admin",
        role: "super_admin",
      },
    };

    if (configuredPassword && configuredPassword.length >= 8) {
      updatePayload.password = configuredPassword;
    }

    const { error: updateErr } = await supabase.auth.admin.updateUserById(userId, updatePayload);
    if (updateErr) {
      throw new Error(`Unable to update Super Admin auth metadata: ${updateErr.message}`);
    }
    console.log(`Updated existing auth account for ${targetEmail}.`);
  }

  const { error: profileErr } = await supabase.from("profiles").upsert(
    {
      id: userId,
      email: targetEmail,
      full_name: targetName,
      account_type: "admin",
      account_status: "active",
      email_verified_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (profileErr) {
    throw new Error(`Failed to upsert Super Admin profile: ${profileErr.message}`);
  }

  const { data: superRole, error: roleErr } = await supabase
    .from("roles")
    .select("id")
    .eq("slug", "super_admin")
    .single();

  if (roleErr || !superRole) {
    throw new Error("super_admin role not found. Apply role seeds before running bootstrap.");
  }

  const { error: userRoleErr } = await supabase.from("user_roles").upsert(
    { user_id: userId, role_id: superRole.id, assigned_by: userId },
    { onConflict: "user_id,role_id" }
  );

  if (userRoleErr) {
    throw new Error(`Failed to assign super_admin role: ${userRoleErr.message}`);
  }

  console.log(`Super Admin bootstrap complete for ${targetEmail} (idempotent).`);
}

bootstrapSuperAdmin().catch((err) => {
  console.error("Super Admin bootstrap failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
