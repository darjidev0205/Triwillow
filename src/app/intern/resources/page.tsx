import { BookOpen, ExternalLink } from "lucide-react";
import { requireActiveInternContext } from "@/lib/auth/session";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { resolveInternWorkspaceContext } from "@/services/phase2-intern-workspace";
import { InternPortalShell } from "@/components/intern/intern-portal-shell";
import { GeometricCard } from "@/components/ui/geometric-primitives";

const CATEGORY_LABELS: Record<string, string> = {
  official_docs: "Official Documentation",
  tutorial: "Tutorials",
  tool: "Development Tools",
  dataset: "Datasets",
  design_reference: "Design References",
  template: "Project Templates",
  guide: "Technical Guides",
  practice: "Practice Resources",
};

export default async function InternResourcesPage() {
  const ctx = await requireActiveInternContext();
  const wsCtx = await resolveInternWorkspaceContext(ctx.userId);
  const admin = createAdminSupabaseClient();

  const { data: resources } = wsCtx
    ? await admin
        .from("learning_resources")
        .select("*")
        .eq("domain_id", wsCtx.domain.id)
        .eq("is_published", true)
        .order("display_order", { ascending: true })
    : { data: [] };

  interface LearningResourceRow {
    id: string;
    title: string;
    url: string;
    category: string;
    description: string;
    difficulty: string;
  }

  const resourceList = (resources ?? []) as LearningResourceRow[];
  const grouped = new Map<string, LearningResourceRow[]>();
  for (const r of resourceList) {
    const arr = grouped.get(r.category) ?? [];
    arr.push(r);
    grouped.set(r.category, arr);
  }

  return (
    <InternPortalShell>
      <div className="space-y-6">
        <div>
          <span
            className="inline-block px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor: `${wsCtx?.domain.accent_color ?? "#4285F4"}22`,
              color: wsCtx?.domain.accent_color ?? "#4285F4",
            }}
          >
            {wsCtx?.domain.name ?? "Assigned Track"}
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Learning Resources
          </h1>
          <p className="mt-1 text-sm text-white/65">
            Verified documentation, free-tier tools, datasets, and guides curated for your assigned domain.
          </p>
        </div>

        {(resources ?? []).length === 0 ? (
          <div className="border border-dashed border-white/15 p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-white/35" />
            <p className="mt-2 text-sm font-semibold text-white">No resources published yet</p>
            <p className="mt-1 text-xs text-white/55">
              Your program administrator will publish curated resources for this domain soon.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {Array.from(grouped.entries()).map(([cat, list]) => (
              <section key={cat} className="space-y-3">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white/80">
                  {CATEGORY_LABELS[cat] ?? cat}
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {list.map((res) => (
                    <a
                      key={res.id}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block"
                    >
                      <GeometricCard accentColor={wsCtx?.domain.accent_color ?? "#4285F4"} surface="dark" cut={14}>
                        <div className="p-5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-white/75">
                              {res.difficulty}
                            </span>
                            <ExternalLink className="h-4 w-4 text-white/40 group-hover:text-[#4285F4]" />
                          </div>
                          <h3 className="mt-3 font-display text-base font-bold text-white group-hover:text-[#4285F4]">
                            {res.title}
                          </h3>
                          <p className="mt-1.5 text-xs text-white/65">{res.description}</p>
                        </div>
                      </GeometricCard>
                    </a>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </InternPortalShell>
  );
}
