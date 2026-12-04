import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { INITIAL_SERVICES } from "@/data/services-seed";
import { INITIAL_DOMAINS } from "@/data/domains-seed";
import type { Service, Domain, Program } from "@/types/database";

export interface PublicProgramCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  credential_type: "project_training" | "supervised_internship";
  duration_days: number;
  required_projects_count: number;
  published_projects_count: number;
  difficulty: "beginner" | "intermediate" | "advanced";
  skills_covered: string[];
  eligibility_text: string;
  application_open: boolean;
  domain: {
    id: string;
    slug: string;
    name: string;
    icon_name: string;
    accent_color: string;
  };
}

export async function getPublishedServices(): Promise<Service[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_published", true)
        .is("deleted_at", null)
        .order("display_order", { ascending: true });

      if (!error && data && data.length > 0) {
        return data as Service[];
      }
    } catch {
      // Fallback handled below when DB is not yet seeded
    }
  }

  return INITIAL_SERVICES.map((svc, i) => ({
    id: `seed-svc-${i + 1}`,
    category_id: null,
    slug: svc.slug,
    title: svc.title,
    short_description: svc.short_description,
    overview: svc.overview,
    icon_name: svc.icon_name,
    accent_color: svc.accent_color,
    image_url: null,
    problems_solved: svc.problems_solved,
    features: svc.features,
    deliverables: svc.deliverables,
    work_process: svc.work_process,
    technologies: svc.technologies,
    faqs: svc.faqs,
    seo_title: svc.title,
    seo_description: svc.short_description,
    display_order: svc.display_order,
    is_published: true,
    is_featured: svc.is_featured,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

export async function getPublishedServiceBySlug(slug: string): Promise<Service | null> {
  const services = await getPublishedServices();
  return services.find((s) => s.slug === slug) ?? null;
}

export async function getPublishedProgramsWithDomains(): Promise<PublicProgramCard[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data: programs, error } = await supabase
        .from("programs")
        .select("*, domain:domains!programs_domain_id_fkey(*)")
        .eq("is_published", true)
        .is("deleted_at", null);

      if (!error && programs && programs.length > 0) {
        const { data: projectCounts } = await supabase
          .from("projects")
          .select("domain_id")
          .eq("is_published", true)
          .is("deleted_at", null);

        const countMap = new Map<string, number>();
        for (const row of projectCounts ?? []) {
          countMap.set(row.domain_id, (countMap.get(row.domain_id) ?? 0) + 1);
        }

        return programs
          .filter((p) => p.domain && p.domain.is_published)
          .map((p) => {
            const dom = p.domain as Domain;
            const availableCount = countMap.get(dom.id) ?? 0;
            return {
              id: p.id,
              slug: dom.slug,
              title: p.title,
              summary: p.summary,
              description: p.description,
              credential_type: p.credential_type,
              duration_days: p.duration_days,
              required_projects_count: p.required_projects_count,
              published_projects_count: availableCount,
              difficulty: p.difficulty,
              skills_covered: Array.isArray(p.skills_covered) ? p.skills_covered : [],
              eligibility_text: p.eligibility_text,
              application_open: p.application_open,
              domain: {
                id: dom.id,
                slug: dom.slug,
                name: dom.name,
                icon_name: dom.icon_name,
                accent_color: dom.accent_color,
              },
            } satisfies PublicProgramCard;
          })
          // Enforce Section 10 rule: published program must have at least required projects
          .filter((item) => item.published_projects_count >= item.required_projects_count);
      }
    } catch {
      // Fallback handled below
    }
  }

  return INITIAL_DOMAINS.map((dom, idx) => ({
    id: `seed-prog-${idx + 1}`,
    slug: dom.slug,
    title: `${dom.name} Program`,
    summary: dom.tagline,
    description: dom.description,
    credential_type: dom.credential_type,
    duration_days: dom.duration_days,
    required_projects_count: dom.required_projects_count,
    published_projects_count: dom.projects.length,
    difficulty: dom.difficulty,
    skills_covered: dom.skills_covered,
    eligibility_text: dom.eligibility_text,
    application_open: true,
    domain: {
      id: `seed-dom-${idx + 1}`,
      slug: dom.slug,
      name: dom.name,
      icon_name: dom.icon_name,
      accent_color: dom.accent_color,
    },
  }));
}

export async function getPublishedDomainProjects(domainSlug: string) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data: dom } = await supabase
        .from("domains")
        .select("*")
        .eq("slug", domainSlug)
        .eq("is_published", true)
        .is("deleted_at", null)
        .maybeSingle();

      if (dom) {
        const { data: projects } = await supabase
          .from("projects")
          .select("id, code, slug, title, overview, difficulty, estimated_hours, tech_stack")
          .eq("domain_id", dom.id)
          .eq("is_published", true)
          .is("deleted_at", null)
          .order("display_order", { ascending: true });

        const { data: program } = await supabase
          .from("programs")
          .select("*")
          .eq("domain_id", dom.id)
          .eq("is_published", true)
          .maybeSingle();

        return {
          domain: dom as Domain,
          program: (program as Program | null) ?? null,
          projects: projects ?? [],
        };
      }
    } catch {
      // Fallback below
    }
  }

  const seed = INITIAL_DOMAINS.find((d) => d.slug === domainSlug);
  if (!seed) return null;
  return {
    domain: {
      id: `seed-${seed.slug}`,
      slug: seed.slug,
      name: seed.name,
      tagline: seed.tagline,
      description: seed.description,
      icon_name: seed.icon_name,
      accent_color: seed.accent_color,
      difficulty: seed.difficulty,
      default_duration_days: seed.duration_days,
      required_projects_count: seed.required_projects_count,
      is_published: true,
      display_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    program: {
      id: `seed-prog-${seed.slug}`,
      domain_id: `seed-${seed.slug}`,
      slug: `${seed.slug}-program`,
      title: `${seed.name} Program`,
      summary: seed.tagline,
      description: seed.description,
      credential_type: seed.credential_type,
      duration_days: seed.duration_days,
      min_duration_days: Math.floor(seed.duration_days / 2),
      required_projects_count: seed.required_projects_count,
      passing_score: 60,
      auto_approve_applications: true,
      auto_issue_certificates: false,
      require_final_evaluation: false,
      difficulty: seed.difficulty,
      skills_covered: seed.skills_covered,
      eligibility_text: seed.eligibility_text,
      application_open: true,
      is_published: true,
      active_version_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    projects: seed.projects.map((p, idx) => ({
      id: `seed-proj-${idx + 1}`,
      code: p.code,
      slug: `${seed.slug}-${idx + 1}`,
      title: p.title,
      overview: p.overview,
      difficulty: p.difficulty,
      estimated_hours: p.estimated_hours,
      tech_stack: p.tech_stack,
    })),
  };
}

export async function getPublishedFaqs() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from("faqs")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true });
      if (data && data.length > 0) return data;
    } catch {
      // Fallback
    }
  }
  return [
    {
      id: "faq-1",
      category: "general",
      question: "What is the difference between client services and student programs?",
      answer:
        "Our agency team builds production websites, apps, AI agents, and creative assets for business clients. Separately, our learning platform trains students through structured real-world project challenges evaluated by mentors.",
    },
    {
      id: "faq-2",
      category: "internships",
      question: "How do project-based training programs differ from supervised internships?",
      answer:
        "Project-based training focuses on independent skill mastery with mentor rubric reviews and issues a Project-Based Training Completion Certificate. Supervised internships include direct mentor oversight, scheduled milestones, and a final evaluation before an Internship Certificate is issued.",
    },
    {
      id: "faq-3",
      category: "internships",
      question: "Do you guarantee job placement?",
      answer:
        "No. We focus on verifiable practical skill development, real project portfolios, and honest evaluation rather than misleading job guarantees or unverified claims.",
    },
    {
      id: "faq-4",
      category: "certificates",
      question: "How can employers verify a certificate?",
      answer:
        "Every issued credential includes a unique unpredictable verification ID and QR code linking to our public /verify portal, which displays verification status without exposing private student contact data.",
    },
    {
      id: "faq-5",
      category: "services",
      question: "How do businesses request a project quotation?",
      answer:
        "Use our Contact or Enquiry form to share your goals, estimated budget, and target timeline. You will receive an immediate reference ID and tailored proposal follow-up.",
    },
  ];
}

export async function getPublishedPortfolio() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from("portfolio_projects")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true });
      return data ?? [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function getPublishedBlogPosts() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("status", "published")
        .order("published_at", { ascending: false });
      return data ?? [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function getPublishedContentSection(sectionKey: string) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from("website_content")
        .select("*")
        .eq("section_key", sectionKey)
        .eq("status", "published")
        .maybeSingle();
      return data;
    } catch {
      return null;
    }
  }
  return null;
}
