import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/session";
import { getDomainProjectsForIntern } from "@/services/phase2-intern-workspace";

export async function GET() {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const data = await getDomainProjectsForIntern(ctx.userId);
  if (!data) {
    return NextResponse.json(
      { error: "No active domain enrollment found for this account." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    domain: data.ctx.domain,
    programTitle: data.ctx.programTitle,
    requirements: data.ctx.requirements,
    projects: data.projects,
  });
}
