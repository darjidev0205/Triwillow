import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { INITIAL_DOMAINS } from "../../src/data/domains-seed";
import { INITIAL_LEARNING_RESOURCES } from "../../src/data/domain-resources-seed";
import { slugify } from "../../src/lib/utils";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

const isDryRun = process.argv.includes("--dry-run");
const forceOverwrite = process.argv.includes("--force");

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey || url.includes("your-project-ref")) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Configure .env.local first."
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Connectivity check
  const { error: pingErr } = await supabase.from("domains").select("id").limit(1);
  if (pingErr) {
    console.error(`Supabase connectivity check failed: ${pingErr.message}`);
    process.exit(1);
  }

  const totalSpecProjects = INITIAL_DOMAINS.reduce((sum, d) => sum + d.projects.length, 0);
  console.log(
    `[db:seed:projects] Mode: ${isDryRun ? "DRY RUN" : "APPLY"} | Domains: ${INITIAL_DOMAINS.length} | Target Projects: ${totalSpecProjects}`
  );

  let createdProjects = 0;
  let updatedProjects = 0;
  let skippedAdminModified = 0;
  let seededMilestones = 0;
  let seededResources = 0;

  const { data: existingDomains } = await supabase
    .from("domains")
    .select("id, slug, name")
    .is("deleted_at", null);

  const domainMap = new Map((existingDomains ?? []).map((d) => [d.slug, d.id]));

  const { data: existingProjects } = await supabase
    .from("projects")
    .select("id, code, admin_modified, active_version_id")
    .is("deleted_at", null);

  const projectMap = new Map((existingProjects ?? []).map((p) => [p.code, p]));

  let domainOrder = 1;
  for (const dom of INITIAL_DOMAINS) {
    let domainId = domainMap.get(dom.slug);
    if (!domainId) {
      if (isDryRun) {
        console.log(`  [dry-run] Would create domain ${dom.slug}`);
      } else {
        const { data: insertedDom, error: domErr } = await supabase
          .from("domains")
          .upsert(
            {
              slug: dom.slug,
              name: dom.name,
              tagline: dom.tagline,
              description: dom.description,
              icon_name: dom.icon_name,
              accent_color: dom.accent_color,
              difficulty: dom.difficulty,
              default_duration_days: dom.duration_days,
              required_projects_count: dom.required_projects_count,
              is_published: true,
              is_active: true,
              display_order: domainOrder,
            },
            { onConflict: "slug" }
          )
          .select("id")
          .single();
        if (domErr || !insertedDom) {
          throw new Error(`Domain ${dom.slug}: ${domErr?.message}`);
        }
        domainId = insertedDom.id;
        domainMap.set(dom.slug, domainId);
      }
    } else if (!isDryRun) {
      await supabase
        .from("domains")
        .update({
          required_projects_count: dom.required_projects_count,
          is_active: true,
        })
        .eq("id", domainId);
    }
    domainOrder++;

    const domainResources = INITIAL_LEARNING_RESOURCES.filter((r) => r.domainSlug === dom.slug);

    // Seed domain-level learning_resources idempotently
    if (domainId && !isDryRun) {
      const { data: existingDomRes } = await supabase
        .from("learning_resources")
        .select("title")
        .eq("domain_id", domainId);
      const existingTitles = new Set((existingDomRes ?? []).map((r) => r.title));
      let resOrder = 1;
      for (const r of domainResources) {
        if (!existingTitles.has(r.title)) {
          await supabase.from("learning_resources").insert({
            domain_id: domainId,
            title: r.title,
            url: r.url,
            category: r.category,
            description: r.description,
            difficulty: r.difficulty,
            is_free: r.is_free,
            is_published: true,
            display_order: resOrder,
          });
          seededResources++;
        }
        resOrder++;
      }
    }

    let projOrder = 1;
    for (const proj of dom.projects) {
      const existing = projectMap.get(proj.code);
      if (existing?.admin_modified && !forceOverwrite) {
        skippedAdminModified++;
        projOrder++;
        continue;
      }

      if (isDryRun) {
        if (existing) updatedProjects++;
        else createdProjects++;
        projOrder++;
        continue;
      }

      const projSlug = slugify(`${proj.code}-${proj.title}`);
      const { data: projRow, error: projErr } = await supabase
        .from("projects")
        .upsert(
          {
            domain_id: domainId!,
            code: proj.code,
            slug: projSlug,
            title: proj.title,
            short_description: proj.short_description ?? proj.overview,
            overview: proj.overview,
            difficulty: proj.difficulty,
            estimated_hours: proj.estimated_hours,
            tech_stack: proj.tech_stack,
            skills_developed: proj.skills_developed ?? proj.learning_objectives,
            is_mandatory_default: Boolean(proj.is_mandatory),
            is_featured: Boolean(proj.is_featured),
            is_recommended: Boolean(proj.is_recommended),
            is_published: true,
            is_archived: false,
            published_at: new Date().toISOString(),
            display_order: projOrder++,
          },
          { onConflict: "code" }
        )
        .select("id, active_version_id")
        .single();

      if (projErr || !projRow) {
        throw new Error(`Project ${proj.code}: ${projErr?.message}`);
      }

      if (existing) updatedProjects++;
      else createdProjects++;

      let versionId = projRow.active_version_id;
      if (!versionId) {
        const { data: vRow, error: vErr } = await supabase
          .from("project_versions")
          .upsert(
            {
              project_id: projRow.id,
              version_number: 1,
              learning_objectives: proj.learning_objectives,
              problem_statement: proj.problem_statement,
              required_features: proj.required_features,
              step_by_step_requirements: proj.step_by_step_requirements,
              advanced_challenges: proj.advanced_challenges,
              learning_resources: domainResources.map((r) => ({
                title: r.title,
                url: r.url,
                type: r.category,
              })),
              expected_deliverables: proj.expected_deliverables,
              submission_guidelines: [
                "Ensure code runs cleanly from a fresh setup using your README.",
                "Never commit API keys, secrets, or .env files.",
              ],
            },
            { onConflict: "project_id,version_number" }
          )
          .select("id")
          .single();

        if (vErr || !vRow) {
          throw new Error(`ProjectVersion ${proj.code}: ${vErr?.message}`);
        }
        versionId = vRow.id;
        await supabase.from("projects").update({ active_version_id: versionId }).eq("id", projRow.id);
      }

      // Seed normalized milestones idempotently (only if none exist for this project)
      const { count: msCount } = await supabase
        .from("project_milestones")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projRow.id);

      if ((msCount ?? 0) === 0 && proj.milestones?.length) {
        await supabase.from("project_milestones").insert(
          proj.milestones.map((m, idx) => ({
            project_id: projRow.id,
            project_version_id: versionId,
            title: m.title,
            description: m.description,
            phase_label: m.phase_label,
            estimated_hours: m.estimated_hours,
            display_order: idx + 1,
          }))
        );
        seededMilestones += proj.milestones.length;
      }

      // Seed normalized requirements idempotently
      const { count: reqCount } = await supabase
        .from("project_requirements")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projRow.id);

      if ((reqCount ?? 0) === 0) {
        const reqRows = [
          ...proj.required_features.map((f, idx) => ({
            project_id: projRow.id,
            project_version_id: versionId,
            requirement_type: "mandatory",
            title: f,
            description: "",
            display_order: idx + 1,
          })),
          ...proj.advanced_challenges.map((c, idx) => ({
            project_id: projRow.id,
            project_version_id: versionId,
            requirement_type: "optional",
            title: c,
            description: "",
            display_order: idx + 1,
          })),
        ];
        if (reqRows.length > 0) {
          await supabase.from("project_requirements").insert(reqRows);
        }
      }

      // Seed normalized deliverables idempotently
      const { count: delivCount } = await supabase
        .from("project_deliverables")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projRow.id);

      if ((delivCount ?? 0) === 0 && proj.expected_deliverables.length > 0) {
        await supabase.from("project_deliverables").insert(
          proj.expected_deliverables.map((d, idx) => ({
            project_id: projRow.id,
            project_version_id: versionId,
            title: d,
            deliverable_type: d.toLowerCase().includes("repo")
              ? "repository"
              : d.toLowerCase().includes("url") || d.toLowerCase().includes("demo")
              ? "live_url"
              : "documentation",
            description: "",
            is_required: true,
            display_order: idx + 1,
          }))
        );
      }

      // Seed normalized rubrics idempotently
      const { count: rubCount } = await supabase
        .from("project_rubrics")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projRow.id);

      if ((rubCount ?? 0) === 0 && proj.rubrics?.length) {
        await supabase.from("project_rubrics").insert(
          proj.rubrics.map((r, idx) => ({
            project_id: projRow.id,
            project_version_id: versionId,
            criterion: r.criterion,
            description: r.description,
            max_points: r.max_points,
            weight_percentage: r.weight_percentage,
            display_order: idx + 1,
          }))
        );
      }

      // Seed normalized project_resources idempotently
      const { count: prCount } = await supabase
        .from("project_resources")
        .select("id", { count: "exact", head: true })
        .eq("project_id", projRow.id);

      if ((prCount ?? 0) === 0 && domainResources.length > 0) {
        await supabase.from("project_resources").insert(
          domainResources.map((r, idx) => ({
            project_id: projRow.id,
            project_version_id: versionId,
            title: r.title,
            url: r.url,
            category: r.category,
            description: r.description,
            is_free: r.is_free,
            display_order: idx + 1,
          }))
        );
      }
    }
  }

  console.log(
    `[db:seed:projects] Complete | Created: ${createdProjects} | Updated: ${updatedProjects} | Skipped (admin-modified): ${skippedAdminModified} | Milestones seeded: ${seededMilestones} | Domain resources seeded: ${seededResources}`
  );
}

main().catch((err) => {
  console.error("[db:seed:projects] Failed:", err);
  process.exit(1);
});
