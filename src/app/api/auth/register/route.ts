import { NextResponse } from "next/server";

/**
 * Public self-registration is permanently disabled for Phase 1.
 * Intern accounts are provisioned strictly after Super Admin approval
 * and payment verification via /admin/interns/new.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Public registration is disabled. Intern portal access is strictly invitation-only and requires Super Admin approval.",
    },
    { status: 403 }
  );
}
