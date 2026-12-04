import "server-only";
import { createClient } from "@supabase/supabase-js";

function resolveServiceRoleKey(): string | undefined {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
}

/**
 * Privileged Supabase Service Role client.
 * NEVER import this module into any Client Component or expose its key to the browser.
 */
export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = resolveServiceRoleKey();

  if (!url || !serviceRoleKey || url.includes("your-project-ref")) {
    throw new Error(
      "Supabase service role credentials are not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)."
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function isSupabaseAdminConfigured(): boolean {
  const serviceRoleKey = resolveServiceRoleKey();
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      serviceRoleKey &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref") &&
      !serviceRoleKey.includes("your-supabase-service-role-key")
  );
}
