import { createClient } from "@supabase/supabase-js";
import { INITIAL_SERVICES } from "../../src/data/services-seed";
import { INITIAL_DOMAINS } from "../../src/data/domains-seed";
import { slugify } from "../../src/lib/utils";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envPath);
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey || url.includes("your-project-ref")) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Copy .env.example to .env.local and configure Supabase first."
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log("Seeding service categories & 14 services...");
  const { data: categories } = await supabase.from("service_categories").select("id, slug");
  const categoryMap = new Map((categories ?? []).map((c) => [c.slug, c.id]));

  for (const svc of INITIAL_SERVICES) {
    const { error } = await supabase.from("services").upsert(
      {
        slug: svc.slug,
        title: svc.title,
        category_id: categoryMap.get(svc.categorySlug) ?? null,
        short_description: svc.short_description,
        overview: svc.overview,
        icon_name: svc.icon_name,
        accent_color: svc.accent_color,
        problems_solved: svc.problems_solved,
        features: svc.features,
        deliverables: svc.deliverables,
        work_process: svc.work_process,
        technologies: svc.technologies,
        faqs: svc.faqs,
        display_order: svc.display_order,
        is_published: true,
        is_featured: svc.is_featured,
      },
      { onConflict: "slug" }
    );
    if (error) throw new Error(`Service ${svc.slug}: ${error.message}`);
  }
  console.log(`Seeded ${INITIAL_SERVICES.length} services.`);

  console.log(`Seeding ${INITIAL_DOMAINS.length} internship domains, programs, and projects...`);
  let domainOrder = 1;
  let totalProjects = 0;

  for (const dom of INITIAL_DOMAINS) {
    const { data: domainRow, error: domErr } = await supabase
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
          display_order: domainOrder++,
        },
        { onConflict: "slug" }
      )
      .select("id")
      .single();

    if (domErr || !domainRow) {
      throw new Error(`Domain ${dom.slug}: ${domErr?.message}`);
    }

    const programSlug = `${dom.slug}-program`;
    const { data: programRow, error: progErr } = await supabase
      .from("programs")
      .upsert(
        {
          domain_id: domainRow.id,
          slug: programSlug,
          title: `${dom.name} Program`,
          summary: dom.tagline,
          description: dom.description,
          credential_type: dom.credential_type,
          duration_days: dom.duration_days,
          min_duration_days: Math.max(7, Math.floor(dom.duration_days / 2)),
          required_projects_count: dom.required_projects_count,
          passing_score: 60,
          auto_approve_applications: true,
          auto_issue_certificates: false,
          require_final_evaluation: false,
          difficulty: dom.difficulty,
          skills_covered: dom.skills_covered,
          eligibility_text: dom.eligibility_text,
          application_open: true,
          is_published: true,
        },
        { onConflict: "slug" }
      )
      .select("id, active_version_id")
      .single();

    if (progErr || !programRow) {
      throw new Error(`Program ${programSlug}: ${progErr?.message}`);
    }

    let programVersionId = programRow.active_version_id;
    if (!programVersionId) {
      const { data: pvRow, error: pvErr } = await supabase
        .from("program_versions")
        .upsert(
          {
            program_id: programRow.id,
            version_number: 1,
            duration_days: dom.duration_days,
            min_duration_days: Math.max(7, Math.floor(dom.duration_days / 2)),
            required_projects_count: dom.required_projects_count,
            passing_score: 60,
            require_final_evaluation: false,
            credential_type: dom.credential_type,
            rules_snapshot: {
              required_projects_count: dom.required_projects_count,
              passing_score: 60,
            },
          },
          { onConflict: "program_id,version_number" }
        )
        .select("id")
        .single();

      if (pvErr || !pvRow) throw new Error(`Program version ${programSlug}: ${pvErr?.message}`);
      programVersionId = pvRow.id;

      await supabase
        .from("programs")
        .update({ active_version_id: programVersionId })
        .eq("id", programRow.id);
    }

    let projOrder = 1;
    for (const proj of dom.projects) {
      const projSlug = `${dom.slug}-${slugify(proj.title)}`;
      const { data: projRow, error: projErr } = await supabase
        .from("projects")
        .upsert(
          {
            domain_id: domainRow.id,
            code: proj.code,
            slug: projSlug,
            title: proj.title,
            overview: proj.overview,
            difficulty: proj.difficulty,
            estimated_hours: proj.estimated_hours,
            tech_stack: proj.tech_stack,
            is_mandatory_default: Boolean(proj.is_mandatory),
            is_published: true,
            display_order: projOrder++,
          },
          { onConflict: "code" }
        )
        .select("id, active_version_id")
        .single();

      if (projErr || !projRow) throw new Error(`Project ${proj.code}: ${projErr?.message}`);

      let projVersionId = projRow.active_version_id;
      if (!projVersionId) {
        const { data: pvData, error: pvErr } = await supabase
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
              learning_resources: [
                { title: "Official Documentation & Best Practices", url: "https://developer.mozilla.org", type: "docs" },
              ],
              expected_deliverables: proj.expected_deliverables,
              submission_guidelines: [
                "Ensure repository is accessible or submit walkthrough video + PDF report.",
                "Include clear setup instructions in README.md.",
                "Do not commit API keys or secrets.",
              ],
            },
            { onConflict: "project_id,version_number" }
          )
          .select("id")
          .single();

        if (pvErr || !pvData) throw new Error(`Project version ${proj.code}: ${pvErr?.message}`);
        projVersionId = pvData.id;

        await supabase.from("projects").update({ active_version_id: projVersionId }).eq("id", projRow.id);
      }

      await supabase.from("program_projects").upsert(
        {
          program_id: programRow.id,
          program_version_id: programVersionId,
          project_id: projRow.id,
          project_version_id: projVersionId,
          is_mandatory: Boolean(proj.is_mandatory),
          display_order: projOrder - 1,
        },
        { onConflict: "program_version_id,project_id" }
      );

      totalProjects++;
    }
  }
  console.log(`Seeded ${INITIAL_DOMAINS.length} domains and ${totalProjects} projects.`);

  // Optional secure Super Admin bootstrap (never hardcoded credentials)
  const bootstrapEmail = (
    process.env.ADMIN_BOOTSTRAP_EMAIL ||
    process.env.BOOTSTRAP_SUPER_ADMIN_EMAIL
  )?.trim().toLowerCase();
  const bootstrapName = (
    process.env.ADMIN_BOOTSTRAP_NAME ||
    process.env.BOOTSTRAP_SUPER_ADMIN_NAME ||
    "Platform Super Admin"
  ).trim();
  const bootstrapPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD?.trim();

  if (bootstrapEmail) {
    console.log(`Bootstrapping Super Admin for ${bootstrapEmail}...`);
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .ilike("email", bootstrapEmail)
      .maybeSingle();

    let userId = existingProfile?.id;
    if (!userId) {
      const tempPassword =
        bootstrapPassword && bootstrapPassword.length >= 8
          ? bootstrapPassword
          : crypto.randomBytes(18).toString("base64url");
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: bootstrapEmail,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { full_name: bootstrapName, account_type: "admin", role: "super_admin" },
      });
      if (createErr || !created.user) {
        throw new Error(`Failed to create bootstrap Super Admin: ${createErr?.message}`);
      }
      userId = created.user.id;
      console.log(
        bootstrapPassword
          ? `Created auth user ${bootstrapEmail} using ADMIN_BOOTSTRAP_PASSWORD.`
          : `Created auth user ${bootstrapEmail}. Use Forgot Password / Reset Password flow to set your permanent password.`
      );
    }

    await supabase
      .from("profiles")
      .update({ account_type: "admin", account_status: "active", full_name: bootstrapName })
      .eq("id", userId);

    const { data: superRole } = await supabase
      .from("roles")
      .select("id")
      .eq("slug", "super_admin")
      .single();

    if (superRole) {
      await supabase
        .from("user_roles")
        .upsert({ user_id: userId, role_id: superRole.id }, { onConflict: "user_id,role_id" });
    }
    console.log("Super Admin role assigned cleanly.");
  }

  console.log("Database seed completed successfully.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
