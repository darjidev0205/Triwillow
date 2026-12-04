import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";
import crypto from "crypto";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  profile: Profile;
  roles: string[];
  permissions: Set<string>;
  isSuperAdmin: boolean;
}

export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const client = isSupabaseAdminConfigured() ? createAdminSupabaseClient() : supabase;

  const { data: profile } = await client
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return null;

  const { data: userRoles } = await client
    .from("user_roles")
    .select("role:roles(id, slug)")
    .eq("user_id", user.id);

  const roles: string[] = [];
  const roleIds: string[] = [];
  for (const ur of userRoles ?? []) {
    const r = ur.role as unknown as { id: string; slug: string } | null;
    if (r) {
      roles.push(r.slug);
      roleIds.push(r.id);
    }
  }

  const isSuperAdmin =
    profile.account_type === "admin" &&
    profile.account_status === "active" &&
    roles.includes("super_admin");

  const permissions = new Set<string>();
  if (roleIds.length > 0 && profile.account_type === "admin" && profile.account_status === "active") {
    const { data: rpRows } = await client
      .from("role_permissions")
      .select("permission:permissions(code)")
      .in("role_id", roleIds);

    for (const row of rpRows ?? []) {
      const p = row.permission as unknown as { code: string } | null;
      if (p?.code) permissions.add(p.code);
    }
  }

  return {
    userId: user.id,
    email: user.email || profile.email,
    profile: profile as Profile,
    roles,
    permissions,
    isSuperAdmin,
  };
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    redirect("/intern/login");
  }
  if (ctx.profile.account_status === "suspended") {
    redirect("/forbidden");
  }
  return ctx;
}

export async function requireActiveInternContext(): Promise<
  AuthenticatedContext & { internId?: string; authorizedInternId?: string }
> {
  const ctx = await requireAuthenticatedUser();
  if (ctx.profile.account_type !== "student") {
    return ctx;
  }

  if (isSupabaseAdminConfigured()) {
    const admin = createAdminSupabaseClient();

    const { data: authIntern } = await admin
      .from("authorized_interns")
      .select("id, intern_id, authorization_status, activated_at")
      .eq("user_id", ctx.userId)
      .maybeSingle();

    const { data: internProf } = await admin
      .from("intern_profiles")
      .select("intern_id, status, must_change_password")
      .eq("user_id", ctx.userId)
      .maybeSingle();

    if (!authIntern && !internProf) {
      redirect("/forbidden");
    }

    if (
      authIntern &&
      ["draft", "pending_payment", "suspended", "revoked", "archived"].includes(
        authIntern.authorization_status
      )
    ) {
      redirect("/forbidden");
    }

    if (
      internProf &&
      ["suspended", "revoked", "terminated", "archived"].includes(internProf.status)
    ) {
      redirect("/forbidden");
    }

    if (internProf?.must_change_password) {
      redirect("/intern/change-password");
    }

    return {
      ...ctx,
      internId: authIntern?.intern_id ?? internProf?.intern_id ?? undefined,
      authorizedInternId: authIntern?.id,
    };
  }

  return ctx;
}

export async function requireStudentOrActiveUser(): Promise<AuthenticatedContext> {
  return requireAuthenticatedUser();
}

export async function requireAdminUser(): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedUser();
  if (ctx.profile.account_type !== "admin" || ctx.profile.account_status !== "active") {
    redirect("/forbidden");
  }
  return ctx;
}

export function hasPermission(ctx: AuthenticatedContext, permissionCode: string): boolean {
  if (ctx.profile.account_type !== "admin" || ctx.profile.account_status !== "active") {
    return false;
  }
  if (ctx.isSuperAdmin) return true;
  return ctx.permissions.has(permissionCode);
}

export async function requirePermission(permissionCode: string): Promise<AuthenticatedContext> {
  const ctx = await requireAdminUser();
  if (!hasPermission(ctx, permissionCode)) {
    redirect("/forbidden");
  }
  return ctx;
}

export async function assertApiPermission(
  permissionCode: string
): Promise<{ ctx: AuthenticatedContext } | { error: string; status: 401 | 403 }> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { error: "Authentication required", status: 401 };
  }
  if (!hasPermission(ctx, permissionCode)) {
    return { error: `Missing required permission: ${permissionCode}`, status: 403 };
  }
  return { ctx };
}

export async function assertActiveInternApi(): Promise<
  { ctx: AuthenticatedContext } | { error: string; status: 401 | 403 }
> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return { error: "Authentication required", status: 401 };
  }
  if (ctx.profile.account_status === "suspended") {
    return { error: "Account is suspended.", status: 403 };
  }
  if (ctx.profile.account_type === "student" && isSupabaseAdminConfigured()) {
    const admin = createAdminSupabaseClient();

    const { data: authIntern } = await admin
      .from("authorized_interns")
      .select("id, authorization_status")
      .eq("user_id", ctx.userId)
      .maybeSingle();

    const { data: internProf } = await admin
      .from("intern_profiles")
      .select("status, must_change_password")
      .eq("user_id", ctx.userId)
      .maybeSingle();

    if (!authIntern && !internProf) {
      return {
        error: "Intern access requires administrator authorization.",
        status: 403,
      };
    }

    if (
      authIntern &&
      ["draft", "pending_payment", "suspended", "revoked", "archived"].includes(
        authIntern.authorization_status
      )
    ) {
      return { error: "Intern access suspended or revoked.", status: 403 };
    }

    if (
      internProf &&
      ["suspended", "revoked", "terminated", "archived"].includes(internProf.status)
    ) {
      return { error: "Intern access suspended.", status: 403 };
    }

    if (internProf?.must_change_password) {
      return { error: "Mandatory password setup required.", status: 403 };
    }
  }
  return { ctx };
}

export async function writeAuditLog(params: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  previousValues?: Record<string, unknown> | null;
  updatedValues?: Record<string, unknown> | null;
  reason?: string | null;
  requestId?: string | null;
}) {
  if (!isSupabaseAdminConfigured()) return;
  const admin = createAdminSupabaseClient();
  await admin.from("audit_logs").insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    previous_values: params.previousValues ?? null,
    updated_values: params.updatedValues ?? null,
    reason: params.reason ?? null,
    request_id: params.requestId ?? crypto.randomUUID(),
  });
}

export async function createNotification(params: {
  userId: string;
  eventType: string;
  title: string;
  message: string;
  linkUrl?: string;
}) {
  if (!isSupabaseAdminConfigured()) return;
  const admin = createAdminSupabaseClient();
  await admin.from("notifications").insert({
    user_id: params.userId,
    event_type: params.eventType,
    title: params.title,
    message: params.message,
    link_url: params.linkUrl ?? null,
  });
}
