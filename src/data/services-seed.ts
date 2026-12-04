export interface ServiceSeedItem {
  slug: string;
  title: string;
  categorySlug: "engineering" | "ai-automation" | "design-growth";
  short_description: string;
  overview: string;
  icon_name: string;
  accent_color: string;
  is_featured: boolean;
  display_order: number;
  problems_solved: string[];
  features: string[];
  deliverables: string[];
  technologies: string[];
  work_process: { step: string; title: string; description: string }[];
  faqs: { question: string; answer: string }[];
}

export const INITIAL_SERVICES: ServiceSeedItem[] = [
  {
    slug: "website-development",
    title: "Website Development",
    categorySlug: "engineering",
    short_description:
      "Fast, conversion-focused brand and marketing websites engineered with modern Next.js architecture and clean SEO foundations.",
    overview:
      "We design and engineer high-speed, responsive websites tailored for credibility, clarity, and organic search performance. Every site is built with structured semantic markup, accessible UI, and CMS control.",
    icon_name: "Globe",
    accent_color: "#4285F4",
    is_featured: true,
    display_order: 1,
    problems_solved: [
      "Slow, template-heavy websites that fail Core Web Vitals and lose leads",
      "Unclear brand positioning and outdated mobile layouts",
      "Difficult content updates requiring developer intervention for simple edits",
    ],
    features: [
      "Server-rendered Next.js pages with dynamic metadata & sitemap",
      "Responsive Swiss-inspired typography and brand system",
      "Integrated lead capture and enquiry workflows",
      "WCAG-conscious keyboard navigation and accessible forms",
    ],
    deliverables: [
      "Production Next.js codebase & deployment setup",
      "CMS / content management configuration",
      "Technical SEO & Open Graph setup",
      "Post-launch handover & documentation",
    ],
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "Vercel"],
    work_process: [
      { step: "01", title: "Discovery & Scope", description: "Audit goals, audience, and content architecture." },
      { step: "02", title: "Design System", description: "Craft responsive layouts and interactive prototypes." },
      { step: "03", title: "Engineering", description: "Build modular components, APIs, and SEO metadata." },
      { step: "04", title: "QA & Launch", description: "Cross-device testing, Lighthouse audit, and rollout." },
    ],
    faqs: [
      {
        question: "Can we update page text and sections ourselves after launch?",
        answer: "Yes, we pair every build with structured content management or clean configuration layers.",
      },
    ],
  },
  {
    slug: "web-application-development",
    title: "Web Application Development",
    categorySlug: "engineering",
    short_description:
      "Full-stack SaaS portals, internal dashboards, and multi-role web platforms backed by secure PostgreSQL databases.",
    overview:
      "From customer portals to operational back-offices, we architect full-stack web applications with strict authentication, row-level security, real-time updates, and clean APIs.",
    icon_name: "AppWindow",
    accent_color: "#4285F4",
    is_featured: true,
    display_order: 2,
    problems_solved: [
      "Fragmented spreadsheets and manual internal workflows",
      "Insecure prototypes that lack proper RBAC and auditability",
      "Unscalable frontend-only tools without persistent relational data",
    ],
    features: [
      "Role-based access control and protected API endpoints",
      "Normalized PostgreSQL schema with migrations & RLS",
      "Interactive analytics charts and exportable reports",
      "Automated transactional notifications",
    ],
    deliverables: [
      "Full-stack application repository",
      "Database schema, migrations, and security policies",
      "Automated test suite & deployment guide",
    ],
    technologies: ["React", "Next.js", "PostgreSQL", "Supabase", "Zod", "Recharts"],
    work_process: [
      { step: "01", title: "System Architecture", description: "Define data models, roles, and API contracts." },
      { step: "02", title: "Core Backend & Auth", description: "Implement database migrations, RLS, and auth flows." },
      { step: "03", title: "Portal UI & Workflows", description: "Develop responsive dashboards and interactive flows." },
      { step: "04", title: "Security & E2E Testing", description: "Verify permissions, edge cases, and performance." },
    ],
    faqs: [
      {
        question: "Do we own the full source code and database?",
        answer: "Yes, all repositories and infrastructure configurations are delivered under your ownership.",
      },
    ],
  },
  {
    slug: "mobile-app-development",
    title: "Mobile App Development",
    categorySlug: "engineering",
    short_description:
      "Cross-platform iOS and Android applications built for smooth performance, offline resilience, and intuitive UX.",
    overview:
      "We build cross-platform mobile experiences connected seamlessly to your cloud backend, push notification pipelines, and analytics.",
    icon_name: "Smartphone",
    accent_color: "#34A853",
    is_featured: false,
    display_order: 3,
    problems_solved: [
      "High cost of maintaining two separate native codebases",
      "Laggy mobile interfaces and inconsistent offline handling",
    ],
    features: [
      "Unified iOS & Android codebase",
      "Secure token authentication & biometric readiness",
      "Push notifications and real-time sync",
    ],
    deliverables: ["Mobile app source code", "Store release builds", "API integration docs"],
    technologies: ["React Native", "Expo", "TypeScript", "Supabase"],
    work_process: [
      { step: "01", title: "UX Flows", description: "Design thumb-friendly mobile navigation." },
      { step: "02", title: "App Build", description: "Implement screens, state, and native modules." },
      { step: "03", title: "Device QA", description: "Validate across iOS and Android viewports." },
    ],
    faqs: [],
  },
  {
    slug: "custom-software-development",
    title: "Custom Software Development",
    categorySlug: "engineering",
    short_description:
      "Tailored software platforms, API integrations, and internal tooling engineered around your exact operational rules.",
    overview:
      "When off-the-shelf SaaS forces awkward workarounds, we build custom software aligned directly with your domain logic and compliance needs.",
    icon_name: "Cpu",
    accent_color: "#4285F4",
    is_featured: false,
    display_order: 4,
    problems_solved: [
      "Expensive per-seat SaaS licenses for rigid tools",
      "Disconnected legacy systems lacking unified reporting",
    ],
    features: ["Custom domain workflows", "Third-party API & webhook bridges", "Audit trails & granular roles"],
    deliverables: ["Custom application & APIs", "Architecture & runbook documentation"],
    technologies: ["TypeScript", "Node.js", "PostgreSQL", "Docker"],
    work_process: [
      { step: "01", title: "Process Audit", description: "Map existing bottlenecks and system boundaries." },
      { step: "02", title: "Iterative Delivery", description: "Ship tested modules in transparent milestones." },
    ],
    faqs: [],
  },
  {
    slug: "ui-ux-design",
    title: "UI/UX Design",
    categorySlug: "design-growth",
    short_description:
      "Modern Swiss-inspired interfaces, design systems, and interactive Figma prototypes built for usability and brand clarity.",
    overview:
      "We craft disciplined visual systems, component libraries, and user journeys that elevate trust and eliminate interface friction.",
    icon_name: "Palette",
    accent_color: "#EA4335",
    is_featured: true,
    display_order: 5,
    problems_solved: [
      "Inconsistent screens that confuse users during onboarding",
      "Lack of reusable design tokens slowing down engineering teams",
    ],
    features: ["Design token systems", "Interactive clickable prototypes", "Mobile & desktop responsive specs"],
    deliverables: ["Figma component library", "Interactive prototype", "Developer handoff guidelines"],
    technologies: ["Figma", "Design Tokens", "WCAG Accessibility"],
    work_process: [
      { step: "01", title: "Wireframing", description: "Structure user flows and information hierarchy." },
      { step: "02", title: "Visual System", description: "Define typography, color semantics, and components." },
    ],
    faqs: [],
  },
  {
    slug: "ai-agents-and-chatbots",
    title: "AI Agents and Chatbots",
    categorySlug: "ai-automation",
    short_description:
      "Goal-oriented AI assistants, retrieval-augmented knowledge bots, and lead-qualifying conversational agents.",
    overview:
      "We build grounded, reliable AI agents with strict guardrails, tool calling, and human handoff—designed to resolve customer questions and automate internal support.",
    icon_name: "Bot",
    accent_color: "#FBBC05",
    is_featured: true,
    display_order: 6,
    problems_solved: [
      "Slow response times on repetitive customer and support queries",
      "Hallucination-prone generic chatbots disconnected from real business data",
    ],
    features: [
      "Grounded RAG knowledge retrieval",
      "Structured tool execution & CRM logging",
      "Clean human escalation workflows",
    ],
    deliverables: ["Configured AI agent service", "Prompt & guardrail suite", "Usage monitoring dashboard"],
    technologies: ["TypeScript", "OpenAI / Gemini APIs", "pgvector", "Next.js"],
    work_process: [
      { step: "01", title: "Use-Case Scoping", description: "Define allowed actions, tone, and safety limits." },
      { step: "02", title: "Knowledge & Evals", description: "Index verified docs and test accuracy." },
    ],
    faqs: [],
  },
  {
    slug: "business-process-automation",
    title: "Business Process Automation",
    categorySlug: "ai-automation",
    short_description:
      "End-to-end workflow automation connecting CRMs, email pipelines, document generation, and operational alerts.",
    overview:
      "Eliminate repetitive copy-paste work by connecting your forms, databases, billing, and notifications into reliable automated pipelines.",
    icon_name: "Workflow",
    accent_color: "#34A853",
    is_featured: true,
    display_order: 7,
    problems_solved: [
      "Manual data entry errors across forms, sheets, and CRMs",
      "Delayed lead follow-ups and missed operational notifications",
    ],
    features: ["Idempotent webhook pipelines", "Retry & failure alerting", "Automated PDF & email dispatch"],
    deliverables: ["Automated workflow pipelines", "Monitoring & error logs"],
    technologies: ["Node.js", "Webhooks", "Resend", "Supabase Edge Functions"],
    work_process: [
      { step: "01", title: "Workflow Mapping", description: "Identify repetitive manual triggers and sinks." },
      { step: "02", title: "Pipeline Build", description: "Implement fault-tolerant automation with logging." },
    ],
    faqs: [],
  },
  {
    slug: "cloud-computing-and-devops",
    title: "Cloud Computing and DevOps",
    categorySlug: "ai-automation",
    short_description:
      "CI/CD automation, cloud architecture, containerization, security hardening, and zero-downtime deployment pipelines.",
    overview:
      "We help engineering teams deploy reliably with automated testing gates, Cloudflare edge protection, and reproducible cloud infrastructure.",
    icon_name: "Cloud",
    accent_color: "#4285F4",
    is_featured: false,
    display_order: 8,
    problems_solved: [
      "Fragile manual deployments and environment drift",
      "Missing backups, SSL misconfigurations, and lack of observability",
    ],
    features: ["Automated CI/CD pipelines", "Cloudflare DNS & security headers", "Database backup strategies"],
    deliverables: ["CI/CD workflows", "Infrastructure setup", "Runbook & recovery docs"],
    technologies: ["Vercel", "Cloudflare", "GitHub Actions", "Docker", "PostgreSQL"],
    work_process: [
      { step: "01", title: "Infra Audit", description: "Review hosting, secrets, and uptime risks." },
      { step: "02", title: "Automation", description: "Establish repeatable staging and production releases." },
    ],
    faqs: [],
  },
  {
    slug: "social-media-management",
    title: "Social Media Management",
    categorySlug: "design-growth",
    short_description:
      "Strategic content calendars, brand-consistent visual storytelling, community management, and monthly growth analytics.",
    overview:
      "Build an authentic digital footprint across LinkedIn, Instagram, and YouTube with cohesive creative direction and consistent publishing.",
    icon_name: "Share2",
    accent_color: "#EA4335",
    is_featured: true,
    display_order: 9,
    problems_solved: [
      "Inconsistent posting schedules and off-brand visuals",
      "Low engagement due to generic, unstrategic content",
    ],
    features: ["Monthly editorial calendar", "Carousel & reel creative direction", "Analytics reporting"],
    deliverables: ["Content calendar", "Branded post assets", "Monthly insights report"],
    technologies: ["Editorial Strategy", "Analytics", "Creative Direction"],
    work_process: [
      { step: "01", title: "Brand Voice", description: "Align messaging pillars and visual templates." },
      { step: "02", title: "Execute & Iterate", description: "Publish, engage, and optimize from real metrics." },
    ],
    faqs: [],
  },
  {
    slug: "ugc-content-creation",
    title: "UGC Content Creation",
    categorySlug: "design-growth",
    short_description:
      "Authentic, conversion-focused user-generated style video ads, product demos, and creator storytelling.",
    overview:
      "Short-form human storytelling engineered for modern social feeds and paid acquisition campaigns—scripted, shot, and edited for retention.",
    icon_name: "Video",
    accent_color: "#EA4335",
    is_featured: false,
    display_order: 10,
    problems_solved: [
      "Over-polished corporate ads that audiences scroll past",
      "Lack of varied creative hooks for performance testing",
    ],
    features: ["Hook-tested scripting", "Vertical 9:16 social optimization", "Multi-variant ad cuts"],
    deliverables: ["Edited vertical video assets", "Hook variations", "Captions & raw exports"],
    technologies: ["Short-Form Production", "Hook Scripting", "Color Grading"],
    work_process: [
      { step: "01", title: "Angle & Script", description: "Develop high-retention hooks and storyboards." },
      { step: "02", title: "Shoot & Edit", description: "Deliver crisp, platform-ready video variants." },
    ],
    faqs: [],
  },
  {
    slug: "video-editing-and-motion-graphics",
    title: "Video Editing and Motion Graphics",
    categorySlug: "design-growth",
    short_description:
      "High-retention video editing, sleek UI motion callouts, product launch reels, and kinetic typography.",
    overview:
      "Transform raw footage and screen recordings into compelling product launches, founder stories, and crisp motion graphics.",
    icon_name: "Film",
    accent_color: "#FBBC05",
    is_featured: false,
    display_order: 11,
    problems_solved: [
      "Raw product demos that fail to communicate value quickly",
      "Inconsistent pacing, audio balance, and visual branding",
    ],
    features: ["UI motion callouts", "Sound design & color polish", "Multi-aspect exports"],
    deliverables: ["Master 4K/1080p renders", "Social cutdowns", "Subtitle files"],
    technologies: ["Motion Graphics", "Kinetic Typography", "Sound Design"],
    work_process: [
      { step: "01", title: "Story Cut", description: "Structure pacing and narrative flow." },
      { step: "02", title: "Motion Polish", description: "Add UI overlays, sound design, and color grade." },
    ],
    faqs: [],
  },
  {
    slug: "digital-marketing",
    title: "Digital Marketing",
    categorySlug: "design-growth",
    short_description:
      "Performance campaigns, technical SEO growth, landing page optimization, and transparent funnel analytics.",
    overview:
      "Connect creative execution with measurable pipeline growth across search, content, and targeted performance campaigns.",
    icon_name: "TrendingUp",
    accent_color: "#34A853",
    is_featured: false,
    display_order: 12,
    problems_solved: [
      "Ad spend wasted on untargeted traffic and weak landing pages",
      "Lack of clear attribution from click to enquiry",
    ],
    features: ["Search & paid social strategy", "Conversion tracking setup", "A/B landing copy refinement"],
    deliverables: ["Campaign structure", "Tracking & pixel setup", "Performance review"],
    technologies: ["Technical SEO", "Google Analytics", "Conversion Optimization"],
    work_process: [
      { step: "01", title: "Funnel Audit", description: "Fix tracking gaps and conversion leaks." },
      { step: "02", title: "Launch & Optimize", description: "Test creatives and refine acquisition cost." },
    ],
    faqs: [],
  },
  {
    slug: "ecommerce-development",
    title: "E-commerce Development",
    categorySlug: "engineering",
    short_description:
      "High-converting online storefronts with fast product discovery, clean checkout UX, and inventory integrations.",
    overview:
      "We build modern digital storefronts engineered for mobile shoppers, rapid page loads, and effortless catalog management.",
    icon_name: "ShoppingBag",
    accent_color: "#34A853",
    is_featured: false,
    display_order: 13,
    problems_solved: [
      "Cart abandonment caused by slow, cluttered checkout flows",
      "Rigid store themes that look identical to competitors",
    ],
    features: ["Fast filtered catalogs", "Custom cart & checkout flows", "Order & inventory sync"],
    deliverables: ["Custom storefront", "Payment & shipping integration", "Admin training"],
    technologies: ["Next.js", "TypeScript", "PostgreSQL", "Stripe / Razorpay Ready"],
    work_process: [
      { step: "01", title: "Catalog Architecture", description: "Design product variants and search filters." },
      { step: "02", title: "Storefront & Checkout", description: "Optimize mobile conversion and speed." },
    ],
    faqs: [],
  },
  {
    slug: "custom-it-solutions",
    title: "Custom IT Solutions",
    categorySlug: "engineering",
    short_description:
      "Dedicated technical advisory, system modernization, security hardening, and multi-system architecture support.",
    overview:
      "Partner with our engineering team to modernize legacy infrastructure, resolve architectural bottlenecks, and build reliable operational tooling.",
    icon_name: "ShieldCheck",
    accent_color: "#4285F4",
    is_featured: false,
    display_order: 14,
    problems_solved: [
      "Technical debt slowing feature velocity and reliability",
      "Lack of senior engineering guidance for growing businesses",
    ],
    features: ["Architecture reviews", "Security & RLS audits", "System integration & migration"],
    deliverables: ["Technical audit report", "Modernization roadmap", "Implementation support"],
    technologies: ["Full-Stack Architecture", "Security Hardening", "Cloud Systems"],
    work_process: [
      { step: "01", title: "Technical Assessment", description: "Evaluate stack health, risks, and costs." },
      { step: "02", title: "Execution Plan", description: "Deliver prioritized fixes and architecture upgrades." },
    ],
    faqs: [],
  },
];
