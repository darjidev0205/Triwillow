import { NextResponse } from "next/server";
import { assertActiveInternApi } from "@/lib/auth/session";
import { startOrResumeAssessmentAttempt } from "@/services/phase4-assessment-service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ assessmentId: string }> }
) {
  const auth = await assertActiveInternApi();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { assessmentId } = await context.params;
  try {
    const attempt = await startOrResumeAssessmentAttempt(auth.ctx.userId, assessmentId);
    return NextResponse.json({ attempt });
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status ?? 500;
    const message = err instanceof Error ? err.message : "Failed to start assessment";
    return NextResponse.json({ error: message }, { status });
  }
}
