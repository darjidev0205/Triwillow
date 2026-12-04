import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";
import { requirePermission } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { GeometricCard } from "@/components/ui/geometric-primitives";

export default async function AdminProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("projects.manage");
  const { id } = await params;
  const admin = createAdminSupabaseClient();

  const [{ data: project }, { data: milestones }, { data: resources }] = await Promise.all([
    admin
      .from("projects")
      .select("*, domain:domains(name, accent_color)")
      .eq("id", id)
      .maybeSingle(),
    admin
      .from("project_milestones")
      .select("*")
      .eq("project_id", id)
      .order("display_order", { ascending: true }),
    admin
      .from("project_resources")
      .select("*")
      .eq("project_id", id)
      .order("display_order", { ascending: true }),
  ]);

  if (!project) {
    return (
      <div className="border border-white/15 p-8 text-center text-white">
        Project not found.
      </div>
    );
  }

  const dom = (Array.isArray(project.domain) ? project.domain[0] : project.domain) as {
    name?: string;
    accent_color?: string;
  } | null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/projects"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase text-white/70 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Projects
        </Link>
        <Link
          href={`/admin/projects/${id}/edit`}
          className="inline-flex items-center gap-2 bg-[#4285F4] px-4 py-2 text-xs font-bold uppercase text-white hover:bg-[#3367D6]"
        >
          <Pencil className="h-3.5 w-3.5" /> Edit Project
        </Link>
      </div>

      <GeometricCard
        accentColor={dom?.accent_color ?? "#4285F4"}
        surface="dark"
        cut={18}
        interactive={false}
      >
        <div className="space-y-4 p-6">
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="font-mono font-bold text-white/80">{project.code}</span>
            <span className="bg-white/10 px-2 py-0.5 text-white">{dom?.name}</span>
            <span className="bg-white/10 px-2 py-0.5 uppercase text-white/80">
              {project.difficulty}
            </span>
            <span className="bg-[#34A853]/20 px-2 py-0.5 font-bold text-[#34A853]">
              {project.is_published ? "Published" : "Draft"}
            </span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white">{project.title}</h1>
          <p className="text-sm text-white/75">{project.overview}</p>

          <div>
            <h2 className="text-xs font-bold uppercase text-[#34A853]">
              Milestones ({milestones?.length ?? 0})
            </h2>
            <ul className="mt-2 space-y-1.5 text-xs text-white/80">
              {(milestones ?? []).map((m, idx) => (
                <li key={m.id}>
                  {idx + 1}. <strong>{m.title}</strong> ({m.phase_label} · ~{m.estimated_hours}h)
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase text-[#4285F4]">
              Resources ({resources?.length ?? 0})
            </h2>
            <ul className="mt-2 space-y-1 text-xs text-white/80">
              {(resources ?? []).map((r) => (
                <li key={r.id}>
                  {r.title} — <span className="text-white/50">{r.url}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </GeometricCard>
    </div>
  );
}
