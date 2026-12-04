import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, CheckCircle2, BookOpen } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui/primitives";
import { ProjectSubmissionPanel } from "@/components/student/project-submission-panel";

export default async function StudentProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireAuthenticatedUser();
  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const { data: ep } = await admin
    .from("enrollment_projects")
    .select(
      "*, project:projects(*, domain:domains(name, slug)), project_version:project_versions(*)"
    )
    .eq("id", id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!ep || !ep.project || !ep.project_version) notFound();

  const [{ data: submissions }, { data: rubrics }] = await Promise.all([
    admin
      .from("submissions")
      .select("*, reviews:submission_reviews(*)")
      .eq("enrollment_project_id", ep.id)
      .order("version_number", { ascending: false }),
    admin
      .from("review_rubrics")
      .select("*")
      .is("domain_id", null)
      .is("project_id", null)
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
  ]);

  const project = ep.project as {
    code: string;
    title: string;
    overview: string;
    difficulty: string;
    estimated_hours: number;
    tech_stack: string[];
    domain?: { name: string };
  };
  const pv = ep.project_version as {
    learning_objectives: string[];
    problem_statement: string;
    required_features: string[];
    step_by_step_requirements: string[];
    advanced_challenges: string[];
    learning_resources: { title: string; url: string }[];
    expected_deliverables: string[];
    submission_guidelines: string[];
    submission_config: Record<string, boolean>;
  };

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] hover:text-[#171717]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Projects
      </Link>

      {/* Header */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#4285F4]">{project.code}</span>
            <Badge variant="neutral">{project.domain?.name}</Badge>
            <Badge variant="neutral" className="capitalize">
              {project.difficulty}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs text-[#666666]">
              <Clock className="h-3.5 w-3.5" /> {project.estimated_hours} hrs est.
            </span>
          </div>
          <Badge variant={ep.status === "approved" ? "green" : "blue"} className="capitalize">
            {ep.status.replace(/_/g, " ")}
          </Badge>
        </div>

        <h1 className="mt-4 font-display text-2xl font-extrabold text-[#171717] sm:text-3xl">
          {project.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#666666]">{project.overview}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(project.tech_stack ?? []).map((t) => (
            <span
              key={t}
              className="rounded-md border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-1 text-xs font-medium text-[#171717]"
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* Submission Controls + History */}
      <ProjectSubmissionPanel
        enrollmentProjectId={ep.id}
        status={ep.status}
        submissionConfig={pv.submission_config || {}}
        submissions={submissions ?? []}
      />

      {/* Detailed Project Specification */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#171717]">Problem Statement</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#374151]">{pv.problem_statement}</p>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#171717]">Required Features</h2>
            <ul className="mt-3 space-y-2">
              {(pv.required_features ?? []).map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-[#374151]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34A853]" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#171717]">
              Step-by-Step Implementation Guide
            </h2>
            <ol className="mt-3 space-y-2.5">
              {(pv.step_by_step_requirements ?? []).map((step, i) => (
                <li key={step} className="flex items-start gap-3 text-sm text-[#374151]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#4285F4]/10 text-xs font-bold text-[#1967d2]">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#171717]">
              Optional Advanced Challenges
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-[#374151]">
              {(pv.advanced_challenges ?? []).map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Sidebar: Objectives, Deliverables, Resources & Rubric */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#171717]">Learning Objectives</h2>
            <ul className="mt-3 space-y-1.5 text-xs text-[#374151]">
              {(pv.learning_objectives ?? []).map((obj) => (
                <li key={obj}>• {obj}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#171717]">
              Expected Deliverables
            </h2>
            <ul className="mt-3 space-y-1.5 text-xs text-[#374151]">
              {(pv.expected_deliverables ?? []).map((d) => (
                <li key={d}>• {d}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="flex items-center gap-1.5 font-display text-base font-bold text-[#171717]">
              <BookOpen className="h-4 w-4 text-[#4285F4]" /> Learning Resources
            </h2>
            <ul className="mt-3 space-y-2 text-xs">
              {(pv.learning_resources ?? []).map((r) => (
                <li key={r.title}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#4285F4] hover:underline"
                  >
                    {r.title} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#171717]">
              Evaluation Rubric (100 pts)
            </h2>
            <div className="mt-3 space-y-2.5">
              {(rubrics ?? []).map((r) => (
                <div key={r.id} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#171717]">{r.criterion_label}</span>
                  <span className="font-mono font-bold text-[#4285F4]">{r.max_points} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
