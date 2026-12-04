import type { CredentialType, DifficultyLevel } from "@/types/database";

export interface ProjectMilestoneSeed {
  title: string;
  description: string;
  phase_label: string;
  estimated_hours: number;
}

export interface ProjectRubricSeed {
  criterion: string;
  description: string;
  max_points: number;
  weight_percentage: number;
}

export interface ProjectSeedSpec {
  code: string;
  title: string;
  short_description?: string;
  overview: string;
  difficulty: DifficultyLevel;
  estimated_hours: number;
  tech_stack: string[];
  skills_developed?: string[];
  learning_objectives: string[];
  problem_statement: string;
  required_features: string[];
  step_by_step_requirements: string[];
  advanced_challenges: string[];
  expected_deliverables: string[];
  milestones?: ProjectMilestoneSeed[];
  rubrics?: ProjectRubricSeed[];
  is_mandatory?: boolean;
  is_featured?: boolean;
  is_recommended?: boolean;
}

export interface DomainSeedSpec {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  icon_name: string;
  accent_color: string;
  difficulty: DifficultyLevel;
  duration_days: number;
  required_projects_count: number;
  credential_type: CredentialType;
  skills_covered: string[];
  eligibility_text: string;
  projects: ProjectSeedSpec[];
}

function makeProject(
  prefix: string,
  index: number,
  title: string,
  overview: string,
  difficulty: DifficultyLevel,
  hours: number,
  tech_stack: string[],
  objectives: string[],
  features: string[]
): ProjectSeedSpec {
  const num = String(index).padStart(2, "0");
  const setupHours = Math.max(1, Math.round(hours * 0.15));
  const coreHours = Math.max(2, Math.round(hours * 0.45));
  const testHours = Math.max(1, Math.round(hours * 0.2));
  const docHours = Math.max(1, hours - setupHours - coreHours - testHours);
  return {
    code: `${prefix}-${num}`,
    title,
    short_description: overview,
    overview,
    difficulty,
    estimated_hours: hours,
    tech_stack,
    skills_developed: [...new Set([...objectives, ...tech_stack.slice(0, 3)])],
    learning_objectives: objectives,
    problem_statement: `Design and build "${title}": ${overview} Ensure clean architecture, input validation, responsive execution, and clear technical documentation.`,
    required_features: features,
    step_by_step_requirements: [
      "Review project specifications and initialize your repository with a clean README.",
      "Design the system structure, component hierarchy, or workflow architecture.",
      "Implement all required core features with proper error handling and validation.",
      "Test edge cases and verify functionality across target environments.",
      "Document setup steps, screenshots/demo walkthrough, and lessons learned.",
    ],
    advanced_challenges: [
      "Add automated unit or integration tests covering core logic.",
      "Optimize performance, accessibility, or observability metrics.",
    ],
    expected_deliverables: [
      "Public or reviewer-accessible source repository",
      "Deployed demo URL or screen-recorded walkthrough",
      "Structured documentation (README / PDF report)",
    ],
    milestones: [
      {
        title: "Research, Architecture & Setup",
        description: `Initialize project structure for ${title}, review requirements, and configure ${tech_stack[0] || "core tooling"}.`,
        phase_label: "Planning",
        estimated_hours: setupHours,
      },
      {
        title: "Core Foundation & Data/UI Structure",
        description: `Implement foundational modules and primary workflow for: ${features[0] || title}.`,
        phase_label: "Foundation",
        estimated_hours: Math.max(1, Math.round(coreHours * 0.45)),
      },
      {
        title: "Feature Implementation & Integration",
        description: `Build remaining core features (${features.slice(1).join("; ") || "key deliverables"}) with validation.`,
        phase_label: "Development",
        estimated_hours: Math.max(1, Math.round(coreHours * 0.55)),
      },
      {
        title: "Edge-Case Testing & Quality Review",
        description: "Verify error states, responsive behavior, security hygiene, and edge cases.",
        phase_label: "Testing",
        estimated_hours: testHours,
      },
      {
        title: "Documentation & Final Packaging",
        description: "Write clear README setup instructions, capture screenshots/demo, and prepare deliverables.",
        phase_label: "Delivery",
        estimated_hours: docHours,
      },
    ],
    rubrics: [
      { criterion: "Functional Completeness", description: "All mandatory features work reliably without critical bugs.", max_points: 35, weight_percentage: 35 },
      { criterion: "Architecture & Code Quality", description: "Clean modular structure, naming, validation, and error handling.", max_points: 25, weight_percentage: 25 },
      { criterion: "Usability, Security & Craft", description: "Responsive UX/accessibility, safe defaults, and attention to detail.", max_points: 20, weight_percentage: 20 },
      { criterion: "Documentation & Deliverables", description: "Clear README, setup instructions, and reproducible demo/artifacts.", max_points: 20, weight_percentage: 20 },
    ],
    is_featured: index <= 2 || index === 15,
    is_recommended: difficulty === "beginner",
  };
}

export const INITIAL_DOMAINS: DomainSeedSpec[] = [
  {
    slug: "full-stack-web-development",
    name: "Full Stack Web Development",
    tagline: "End-to-end modern web engineering with databases, auth, and APIs",
    description:
      "Master frontend interfaces, relational database modeling, authentication, REST/Server APIs, and production deployment by shipping real full-stack systems.",
    icon_name: "Layers",
    accent_color: "#4285F4",
    difficulty: "intermediate",
    duration_days: 45,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["Next.js", "TypeScript", "PostgreSQL", "REST APIs", "Auth & RBAC", "Testing"],
    eligibility_text: "Basic familiarity with HTML, CSS, JavaScript, and Git.",
    projects: [
      makeProject("FSW", 1, "Personal Portfolio Website", "Responsive developer portfolio with project showcase and contact workflow.", "beginner", 8, ["Next.js", "Tailwind CSS", "TypeScript"], ["Semantic HTML & responsive grids", "Clean UI hierarchy"], ["Hero & about sections", "Project gallery with filters", "Validated contact form"]),
      makeProject("FSW", 2, "Responsive Business Landing Page", "High-conversion agency landing page with service blocks and FAQ.", "beginner", 10, ["Next.js", "Tailwind CSS", "Framer Motion"], ["Editorial typography", "Mobile-first navigation"], ["Responsive navbar & drawer", "Bento service grid", "Interactive FAQ accordion"]),
      makeProject("FSW", 3, "Weather Application", "Real-time weather forecast app with location search and unit toggling.", "beginner", 10, ["React", "TypeScript", "REST API"], ["Async API fetching", "Loading & error states"], ["City search & geolocation", "5-day forecast cards", "Metric/Imperial toggle"]),
      makeProject("FSW", 4, "Expense Tracker", "Personal finance tracker with categorized transactions and monthly summaries.", "beginner", 12, ["React", "TypeScript", "PostgreSQL"], ["CRUD state & persistence", "Category aggregations"], ["Add/edit/delete transactions", "Category breakdown chart", "CSV export"]),
      makeProject("FSW", 5, "E-commerce Product Website", "Product catalog storefront with cart management and checkout preview.", "intermediate", 16, ["Next.js", "TypeScript", "Tailwind CSS"], ["Cart state architecture", "Filtered product search"], ["Catalog with category & price filters", "Persistent cart drawer", "Order summary validation"]),
      makeProject("FSW", 6, "Task Management System", "Kanban and list task manager with status lanes and priority tags.", "intermediate", 16, ["Next.js", "Supabase", "Zod"], ["Relational task modeling", "Optimistic UI updates"], ["Multi-status task board", "Due dates & priority filters", "Database persistence"]),
      makeProject("FSW", 7, "Authentication Dashboard", "Secure auth system with registration, login, password reset, and protected routes.", "intermediate", 16, ["Next.js", "Supabase Auth", "TypeScript"], ["Session cookies & middleware", "Server-side route guards"], ["Signup & login validation", "Protected dashboard shell", "Profile update form"]),
      makeProject("FSW", 8, "Blog Management System", "Markdown-powered publishing platform with drafts, tags, and admin editor.", "intermediate", 18, ["Next.js", "PostgreSQL", "Zod"], ["Dynamic slug routing", "Sanitized content rendering"], ["Public blog & article pages", "Draft vs published workflow", "SEO metadata per post"]),
      makeProject("FSW", 9, "URL Shortener", "Link shortener with custom aliases, click analytics, and expiration rules.", "intermediate", 14, ["Next.js", "PostgreSQL", "TypeScript"], ["Atomic redirect counters", "Slug collision handling"], ["Short code generator", "Click tracking log", "Link management table"]),
      makeProject("FSW", 10, "Real-Time Chat Application", "Multi-room real-time messaging app using WebSockets / Supabase Realtime.", "intermediate", 18, ["React", "Supabase Realtime", "TypeScript"], ["Realtime subscriptions", "Presence & typing states"], ["Channel list & message feed", "Authenticated message sender", "Unread indicator"]),
      makeProject("FSW", 11, "Online Quiz Platform", "Timed assessment platform with question banks, scoring, and review history.", "intermediate", 18, ["Next.js", "PostgreSQL", "Zod"], ["Server-side score calculation", "Timer integrity"], ["Timed quiz runner", "Instant result breakdown", "Attempt history table"]),
      makeProject("FSW", 12, "Event Management System", "Event discovery and registration platform with capacity limits and tickets.", "advanced", 20, ["Next.js", "PostgreSQL", "Resend"], ["Transactional seat booking", "QR pass generation"], ["Event creation & listing", "Capacity-checked registration", "Attendee roster export"]),
      makeProject("FSW", 13, "Inventory Management System", "Warehouse stock tracker with low-stock alerts and SKU movement logs.", "advanced", 22, ["Next.js", "PostgreSQL", "Recharts"], ["Audit-logged stock deltas", "Role-based warehouse actions"], ["SKU catalog & stock levels", "Inbound/outbound movement log", "Low-stock alert summary"]),
      makeProject("FSW", 14, "API Integration Dashboard", "Unified operations hub aggregating webhooks and third-party API metrics.", "advanced", 20, ["Next.js", "TypeScript", "Recharts"], ["Rate-limit resilient fetching", "Webhook signature verification"], ["Multi-source status cards", "Retryable webhook log", "Filterable metric charts"]),
      makeProject("FSW", 15, "Full Stack SaaS Application", "Multi-tenant SaaS starter with team workspaces, RBAC, and audit logs.", "advanced", 28, ["Next.js", "Supabase", "RLS", "TypeScript"], ["Tenant isolation via RLS", "Production RBAC & audit trail"], ["Workspace & role invites", "Tenant-isolated CRUD module", "Activity audit log"]),
    ],
  },
  {
    slug: "frontend-development",
    name: "Frontend Development",
    tagline: "High-craft interfaces, state architecture, and accessible UI engineering",
    description:
      "Build responsive, accessible, animation-refined web applications using React, Next.js, TypeScript, and modern CSS design systems.",
    icon_name: "Monitor",
    accent_color: "#EA4335",
    difficulty: "beginner",
    duration_days: 30,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["React", "TypeScript", "Tailwind CSS", "Framer Motion", "Accessibility", "State Management"],
    eligibility_text: "Familiarity with HTML, CSS, and core JavaScript.",
    projects: [
      makeProject("FE", 1, "Swiss Editorial Portfolio", "Grid-disciplined portfolio with keyboard-accessible navigation and dark/light modes.", "beginner", 8, ["React", "Tailwind CSS"], ["Typography hierarchy", "Responsive CSS grid"], ["Hero & work grid", "Accessible theme toggle", "Contact section"]),
      makeProject("FE", 2, "Interactive Pricing & Plan Matrix", "SaaS pricing configurator with billing toggles and feature comparison.", "beginner", 8, ["React", "TypeScript"], ["Derived state calculation", "Accessible switch controls"], ["Monthly/annual toggle", "Tier comparison matrix", "Interactive FAQ"]),
      makeProject("FE", 3, "Accessible Component Library", "Reusable set of modals, tabs, toasts, and form controls with ARIA support.", "beginner", 12, ["React", "Radix UI", "TypeScript"], ["Focus management", "Keyboard navigation"], ["Dialog & dropdown primitives", "Form validation states", "Documentation page"]),
      makeProject("FE", 4, "Movie & Media Explorer", "Searchable media catalog with debounced filtering, bookmarks, and detail drawer.", "beginner", 12, ["React", "TypeScript"], ["Debounced search", "Skeleton loading UI"], ["Live search & genre filter", "Saved watchlist state", "Detail modal"]),
      makeProject("FE", 5, "Markdown Note Workspace", "Split-pane note editor with live preview, folders, and tag filtering.", "intermediate", 14, ["React", "TypeScript", "Tailwind CSS"], ["Split layout UX", "Keyboard shortcuts"], ["Live markdown preview", "Tag & folder filtering", "Export note to file"]),
      makeProject("FE", 6, "Interactive Data Table Engine", "Sortable, filterable, paginated enterprise data grid with CSV export.", "intermediate", 14, ["React", "TypeScript"], ["Multi-column sorting", "Accessible pagination"], ["Search & status filters", "Column visibility toggle", "CSV download"]),
      makeProject("FE", 7, "Multi-Step Onboarding Wizard", "Validated multi-step application form with step persistence and review summary.", "intermediate", 14, ["React Hook Form", "Zod"], ["Schema-driven step validation", "Accessible error summaries"], ["4-step progress tracker", "Per-step Zod validation", "Final review screen"]),
      makeProject("FE", 8, "Kanban Workflow Board", "Interactive task board with keyboard-accessible card moves and filtering.", "intermediate", 16, ["React", "Framer Motion", "TypeScript"], ["Layout animations", "Clean state reducers"], ["Column lanes & card drawer", "Priority & assignee tags", "Search filter"]),
      makeProject("FE", 9, "Analytics Dashboard UI", "Responsive SaaS metrics dashboard with Recharts visualizations and date filters.", "intermediate", 16, ["Next.js", "Recharts", "Tailwind CSS"], ["Responsive chart containers", "KPI card hierarchy"], ["Area & donut charts", "Date range filter", "Empty & loading states"]),
      makeProject("FE", 10, "Design Token Playground", "Live theme and typography token inspector exporting CSS variables.", "advanced", 16, ["React", "TypeScript"], ["CSS custom properties", "Contrast ratio checking"], ["Color & font editors", "WCAG contrast badge", "Copyable CSS output"]),
      makeProject("FE", 11, "Audio / Video Timeline Previewer", "Interactive media timeline UI with markers, playback scrubbing, and layers.", "advanced", 18, ["React", "TypeScript", "Framer Motion"], ["Time-scale math", "Custom scrubbers"], ["Playhead & zoom controls", "Track markers", "Clip inspector panel"]),
      makeProject("FE", 12, "Real-Time Collaborative Whiteboard UI", "Canvas/SVG diagramming board with zoom, pan, and shape palette.", "advanced", 20, ["React", "TypeScript", "SVG/Canvas"], ["Viewport transform math", "Undo/redo history stack"], ["Shape & connector tools", "Pan & zoom controls", "JSON export/import"]),
      makeProject("FE", 13, "Accessible E-Commerce Storefront UI", "Responsive storefront interface with faceted filters, quick-view drawer, and keyboard-safe cart.", "intermediate", 16, ["Next.js", "Tailwind CSS", "Radix UI"], ["Faceted filter state", "Accessible drawer focus traps"], ["Multi-facet filter sidebar", "Quick-view product modal", "Slide-over cart drawer"]),
      makeProject("FE", 14, "Interactive Documentation & Code Playground", "Developer docs shell with live component previews, copyable snippets, and command palette.", "advanced", 18, ["Next.js", "TypeScript", "Tailwind CSS"], ["Command palette search", "Live preview sandboxing"], ["Cmd+K search modal", "Copy-to-clipboard code blocks", "Responsive sidebar TOC"]),
      makeProject("FE", 15, "Micro-Frontend Shell & Performance Audit", "Optimize Core Web Vitals (LCP, CLS, INP) on a multi-route React application.", "advanced", 20, ["Next.js", "Web Vitals", "TypeScript"], ["Bundle splitting & lazy loading", "Zero-CLS skeleton states"], ["Code-split heavy routes", "Lighthouse >= 95 report", "Reduced-motion support"]),
    ],
  },
  {
    slug: "backend-development",
    name: "Backend Development",
    tagline: "Scalable APIs, relational data modeling, queues, and security",
    description:
      "Architect production-grade REST and webhook backends with PostgreSQL, caching, rate limiting, role-based access control, and structured observability.",
    icon_name: "Server",
    accent_color: "#4285F4",
    difficulty: "intermediate",
    duration_days: 45,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["Node.js / TypeScript", "PostgreSQL", "REST APIs", "RBAC & JWT", "Rate Limiting", "Testing"],
    eligibility_text: "Basic programming skills in JavaScript, TypeScript, or Python.",
    projects: [
      makeProject("BE", 1, "Multi-Role Auth & Session Service", "Build an authentication microservice with hashed tokens, RBAC, and audit logging.", "beginner", 12, ["TypeScript", "PostgreSQL", "Zod"], ["Password hashing & token digests", "Role guard middleware"], ["Register & login endpoints", "Refresh token rotation", "Audit trail table"]),
      makeProject("BE", 2, "Rate-Limited API Gateway Proxy", "Implement sliding-window rate limiting and structured request tracing.", "intermediate", 14, ["Node.js", "PostgreSQL", "HTTP"], ["Sliding window counters", "Abuse mitigation headers"], ["IP & user rate limiter", "Retry-After headers", "Healthcheck endpoint"]),
      makeProject("BE", 3, "Transactional Ledger & Order API", "Design ACID-safe database transactions for inventory reservation and invoicing.", "intermediate", 16, ["PostgreSQL", "TypeScript"], ["Database transactions & locks", "Idempotency keys"], ["Idempotent create-order API", "Rollback on conflict", "Statement export"]),
      makeProject("BE", 4, "Reliable Webhook Dispatcher & Retry Queue", "Build a signed outbound webhook worker with exponential backoff and delivery logs.", "advanced", 18, ["TypeScript", "PostgreSQL", "HMAC"], ["HMAC payload signing", "Exponential backoff retries"], ["Subscriber registry", "Delivery attempt logs", "Dead-letter replay"]),
      makeProject("BE", 5, "Multi-Tenant SaaS Backend Core", "Architect organization-scoped APIs enforced with PostgreSQL Row Level Security.", "advanced", 22, ["PostgreSQL", "RLS", "TypeScript"], ["Tenant isolation via RLS", "API pagination & filtering"], ["Scoped CRUD endpoints", "Webhook & CSV exports", "Integration test suite"]),
      makeProject("BE", 6, "URL Shortener & Click Analytics API", "High-throughput redirect service with custom aliases, expiry, and referrer stats.", "beginner", 10, ["Node.js", "PostgreSQL", "TypeScript"], ["Base62 slug generation", "Atomic click increments"], ["Shorten & redirect endpoints", "Custom alias validation", "Daily click aggregation"]),
      makeProject("BE", 7, "File Upload & Signed Storage Gateway", "Backend service validating file magic bytes and issuing short-lived presigned URLs.", "beginner", 12, ["TypeScript", "S3 / Supabase Storage"], ["Magic-byte validation", "Private bucket access"], ["MIME & size enforcement", "Presigned upload/download API", "File metadata table"]),
      makeProject("BE", 8, "Full-Text Search & Faceted Query Service", "PostgreSQL tsvector/GIN search API supporting weighted ranking and facet counts.", "intermediate", 14, ["PostgreSQL", "TypeScript", "Zod"], ["GIN full-text indexing", "Cursor-based pagination"], ["Weighted search endpoint", "Dynamic facet counts", "Query benchmark notes"]),
      makeProject("BE", 9, "Scheduled Job & Cron Orchestration Engine", "Idempotent background job runner with distributed locks and execution history.", "intermediate", 16, ["Node.js", "PostgreSQL", "TypeScript"], ["Advisory/row locking", "Dead-letter recovery"], ["Job registry & lock table", "Cron schedule runner", "Failure alert log"]),
      makeProject("BE", 10, "Notification Fan-Out & Preferences Service", "Unified email/in-app notification dispatcher respecting user channel preferences.", "intermediate", 14, ["TypeScript", "PostgreSQL", "Resend"], ["Template rendering", "Preference opt-out checks"], ["Multi-channel dispatcher", "User preference endpoints", "Delivery status log"]),
      makeProject("BE", 11, "GraphQL / tRPC Typed API Layer", "End-to-end type-safe API layer with DataLoader batching to prevent N+1 queries.", "advanced", 18, ["TypeScript", "PostgreSQL", "Zod"], ["N+1 query elimination", "Schema-driven validation"], ["Batched relation loaders", "Auth context middleware", "Integration test suite"]),
      makeProject("BE", 12, "Observability & Audit Trail Middleware", "Structured JSON logging, request-ID tracing, and immutable append-only audit logs.", "advanced", 18, ["TypeScript", "PostgreSQL", "OpenTelemetry"], ["Correlation ID propagation", "Tamper-evident audit logs"], ["Request tracing middleware", "Append-only audit table", "Health & readiness probes"]),
    ],
  },
  {
    slug: "python-development",
    name: "Python Development",
    tagline: "Backend APIs, CLI automation, data tooling, and clean Python engineering",
    description:
      "Strengthen algorithmic thinking, object-oriented design, FastAPI backend services, testing with pytest, and practical Python automation.",
    icon_name: "Terminal",
    accent_color: "#34A853",
    difficulty: "beginner",
    duration_days: 30,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["Python 3.12", "FastAPI", "SQLite/PostgreSQL", "Pytest", "CLI Tools", "AsyncIO"],
    eligibility_text: "Basic programming logic in any language.",
    projects: [
      makeProject("PY", 1, "CLI Expense & Budget Manager", "Command-line finance tracker with SQLite storage and monthly reports.", "beginner", 8, ["Python", "SQLite", "argparse"], ["CLI subcommands", "Parameterized SQL queries"], ["Add/list/filter expenses", "Category summary report", "CSV export"]),
      makeProject("PY", 2, "Automated File Organizer & Deduplicator", "Safe directory organizer that groups files by type and detects SHA-256 duplicates.", "beginner", 8, ["Python", "pathlib", "hashlib"], ["File hashing", "Dry-run safety patterns"], ["Dry-run preview mode", "Duplicate hash report", "Undo log manifest"]),
      makeProject("PY", 3, "Markdown Static Site Generator", "Python generator converting Markdown folders and templates into clean HTML.", "beginner", 10, ["Python", "Jinja2", "Markdown"], ["Template rendering", "CLI build pipeline"], ["Frontmatter parser", "HTML layout templates", "Sitemap output"]),
      makeProject("PY", 4, "RESTful Task API with FastAPI", "Typed FastAPI service with Pydantic validation, SQLite/Postgres, and OpenAPI docs.", "intermediate", 14, ["Python", "FastAPI", "Pydantic"], ["Request/response schemas", "Dependency injection"], ["CRUD task endpoints", "Pagination & status filter", "Pytest API tests"]),
      makeProject("PY", 5, "URL Health & Uptime Monitor", "Async website availability checker logging latency and HTTP status alerts.", "intermediate", 12, ["Python", "asyncio", "httpx"], ["Concurrent async checks", "Structured logging"], ["Configurable target list", "Latency percentiles", "Failure summary report"]),
      makeProject("PY", 6, "PDF Invoice & Report Generator", "Automated script turning structured JSON orders into clean branded PDF invoices.", "intermediate", 12, ["Python", "ReportLab / WeasyPrint", "Pydantic"], ["Schema validation", "Deterministic PDF layout"], ["Line-item tax calculation", "Batch PDF generation", "Template configuration"]),
      makeProject("PY", 7, "Rate-Limited API Gateway Proxy", "Lightweight FastAPI proxy implementing token-bucket rate limiting and caching.", "intermediate", 14, ["Python", "FastAPI", "Pytest"], ["Token-bucket algorithm", "HTTP header forwarding"], ["Per-IP rate limiter", "TTL response cache", "Metrics endpoint"]),
      makeProject("PY", 8, "ETL CSV/JSON Data Pipeline", "Configurable ingestion pipeline validating messy CSVs into normalized PostgreSQL tables.", "intermediate", 16, ["Python", "Pydantic", "PostgreSQL"], ["Row-level validation", "Dead-letter error logs"], ["Schema mapping config", "Quarantine invalid rows", "Idempotent upserts"]),
      makeProject("PY", 9, "JWT Auth & RBAC Microservice", "Authentication service with Argon2 password hashing and role permissions.", "advanced", 16, ["Python", "FastAPI", "PyJWT"], ["Password hashing best practices", "Role permission decorators"], ["Register/login/refresh tokens", "Protected admin routes", "Unit security tests"]),
      makeProject("PY", 10, "Background Job Queue Worker", "Resilient task runner supporting retries, exponential backoff, and dead-letter states.", "advanced", 18, ["Python", "asyncio", "SQLite/Postgres"], ["Retry backoff logic", "Idempotent job locking"], ["Enqueue & worker loop", "Retry count tracking", "Status inspection CLI"]),
      makeProject("PY", 11, "Log Analyzer & Anomaly Summarizer", "Stream parser processing large server logs into error clusters and traffic spikes.", "advanced", 16, ["Python", "Regex", "Pytest"], ["Streaming file I/O", "Statistical spike detection"], ["Nginx/JSON log parser", "Top error endpoints", "Markdown summary report"]),
      makeProject("PY", 12, "Multi-Tenant Webhook Dispatcher", "Reliable outbound webhook delivery service with HMAC signatures and delivery logs.", "advanced", 20, ["Python", "FastAPI", "HMAC-SHA256"], ["Cryptographic signing", "Delivery audit logs"], ["Endpoint subscription API", "Signed payload dispatch", "Retry history"]),
      makeProject("PY", 13, "Automated Database Backup & Integrity Verifier", "CLI tool dumping SQLite/Postgres backups, computing SHA-256 checksums, and testing restores.", "intermediate", 14, ["Python", "PostgreSQL", "hashlib"], ["Checksum verification", "Automated restore drills"], ["Scheduled backup CLI", "SHA-256 manifest file", "Restore verification check"]),
      makeProject("PY", 14, "Async Web Scraper & Politeness Engine", "Ethical HTML data extractor respecting robots.txt, rate limits, and structured JSON export.", "intermediate", 14, ["Python", "httpx", "BeautifulSoup"], ["Robots.txt compliance", "Rate-limited async queues"], ["Robots.txt parser", "Per-domain rate limiter", "Validated JSON/CSV export"]),
      makeProject("PY", 15, "Plugin-Based Python CLI Framework", "Extensible command-line developer toolkit with entry-point plugins and rich terminal output.", "advanced", 18, ["Python", "Typer / Click", "Pytest"], ["Plugin discovery architecture", "Packaging with pyproject.toml"], ["Dynamic plugin loader", "Config file validation", "90%+ pytest coverage"]),
    ],
  },
  {
    slug: "java-development",
    name: "Java Development",
    tagline: "Object-oriented architecture, Spring Boot APIs, and enterprise backend systems",
    description:
      "Build modular Java applications and Spring Boot microservices with clean OOP design, JPA persistence, automated JUnit testing, and REST security.",
    icon_name: "Coffee",
    accent_color: "#EA4335",
    difficulty: "intermediate",
    duration_days: 45,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["Java 21", "Spring Boot", "Spring Data JPA", "PostgreSQL", "JUnit 5", "Maven"],
    eligibility_text: "Basic programming familiarity and object-oriented concepts.",
    projects: [
      makeProject("JAVA", 1, "Console Banking & Ledger Simulator", "Thread-safe OOP ledger supporting deposits, transfers, and statement exports.", "beginner", 10, ["Java 21", "JUnit 5"], ["Encapsulation & exceptions", "BigDecimal currency math"], ["Account hierarchy", "Transaction audit list", "JUnit unit tests"]),
      makeProject("JAVA", 2, "Library Inventory REST Service", "Spring Boot CRUD service with DTO mapping, pagination, and validation.", "beginner", 12, ["Spring Boot", "PostgreSQL", "Bean Validation"], ["Controller-Service-Repository layers", "Global exception handler"], ["Book catalog endpoints", "Pagination & search", "OpenAPI documentation"]),
      makeProject("JAVA", 3, "Employee Leave & Approval API", "Workflow microservice managing role-based approvals and overlap checks.", "intermediate", 16, ["Spring Boot", "Spring Security", "JPA"], ["State machine validation", "Role-based endpoints"], ["Leave request endpoints", "Manager approval guard", "Integration tests"]),
      makeProject("JAVA", 4, "Event Ticketing Concurrency Engine", "Reservation backend preventing overselling with optimistic locking.", "advanced", 18, ["Spring Boot", "PostgreSQL", "Transactions"], ["Optimistic @Version locking", "Idempotent booking API"], ["Seat inventory service", "Concurrency stress test", "Booking receipt endpoint"]),
      makeProject("JAVA", 5, "Multi-Module SaaS Billing Service", "Enterprise Spring Boot API featuring JWT auth, invoicing, and audit logs.", "advanced", 22, ["Java 21", "Spring Security", "Docker"], ["Modular architecture", "Production observability"], ["JWT authentication filter", "Invoice export API", "Structured audit log"]),
      makeProject("JAVA", 6, "Student Course Enrollment REST API", "Spring Boot service managing course capacities, prerequisites, and waitlists.", "beginner", 12, ["Java 21", "Spring Boot", "JPA"], ["Entity relationships", "Validation annotations"], ["Course & student CRUD", "Capacity-checked enrollment", "Waitlist promotion"]),
      makeProject("JAVA", 7, "Rate-Limited API Filter & Cache Layer", "Custom Spring WebFilter implementing token-bucket throttling and Caffeine caching.", "intermediate", 14, ["Spring Boot", "Caffeine", "JUnit 5"], ["Servlet filter chain", "Cache invalidation"], ["Per-IP rate limiter filter", "TTL cache configuration", "MockMvc filter tests"]),
      makeProject("JAVA", 8, "Asynchronous Email & PDF Report Worker", "Spring @Async background worker generating PDF summaries and tracking job status.", "intermediate", 16, ["Spring Boot", "OpenPDF", "PostgreSQL"], ["Async thread pools", "Job state persistence"], ["Async job trigger API", "PDF report generator", "Retryable failure log"]),
      makeProject("JAVA", 9, "OAuth2 & Role-Permission Matrix Service", "Fine-grained Spring Security method-level authorization with custom permission evaluators.", "intermediate", 16, ["Spring Security", "JWT", "PostgreSQL"], ["Method-level @PreAuthorize", "Permission matrix design"], ["Role-permission seeder", "Custom PermissionEvaluator", "Security integration tests"]),
      makeProject("JAVA", 10, "Flyway Database Migration & Audit System", "Versioned schema evolution with Hibernate Envers / JPA entity audit trails.", "intermediate", 14, ["Spring Boot", "Flyway", "PostgreSQL"], ["Forward-only migrations", "Entity change auditing"], ["Flyway SQL migrations", "Audit log interceptor", "Diff history endpoint"]),
      makeProject("JAVA", 11, "Kafka / Queue Event-Driven Order Processor", "Decoupled producer-consumer workflow with idempotent event consumption.", "advanced", 20, ["Spring Boot", "Kafka / RabbitMQ", "Docker"], ["Idempotent consumers", "Dead-letter queues"], ["Order event producer", "Idempotent consumer service", "DLQ replay handler"]),
      makeProject("JAVA", 12, "Observability-Ready Microservice Template", "Spring Boot Actuator, Micrometer Prometheus metrics, and structured JSON logging.", "advanced", 18, ["Spring Boot", "Actuator", "Micrometer"], ["Custom business metrics", "Readiness & liveness probes"], ["Actuator health endpoints", "Prometheus metrics scrape", "Docker Compose stack"]),
    ],
  },
  {
    slug: "mobile-app-development",
    name: "Mobile App Development",
    tagline: "Cross-platform mobile engineering with smooth navigation, offline state, and APIs",
    description:
      "Develop responsive iOS and Android apps with React Native / Flutter, gesture-friendly UI, local caching, push workflows, and API integration.",
    icon_name: "Smartphone",
    accent_color: "#34A853",
    difficulty: "intermediate",
    duration_days: 45,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["React Native / Expo", "TypeScript", "Mobile Navigation", "Offline Storage", "REST APIs", "Testing"],
    eligibility_text: "Familiarity with JavaScript/TypeScript or Dart and component UI.",
    projects: [
      makeProject("MOB", 1, "Habit & Daily Focus Tracker", "Mobile productivity tracker with streak visualization and local persistence.", "beginner", 10, ["React Native", "TypeScript", "AsyncStorage"], ["Mobile layout spacing", "Persistent local state"], ["Daily check-in list", "Streak calendar summary", "Custom reminder toggle"]),
      makeProject("MOB", 2, "Expense & Split Ledger App", "Multi-screen finance tracker with category charts and offline queue.", "beginner", 12, ["Expo", "TypeScript", "Charts"], ["Stack & tab navigation", "Form validation on mobile"], ["Quick expense entry", "Monthly spending chart", "CSV export share sheet"]),
      makeProject("MOB", 3, "Field Service Task Companion", "Offline-first work order mobile app syncing status changes when back online.", "intermediate", 16, ["React Native", "SQLite", "REST API"], ["Offline sync queue", "Network status awareness"], ["Job checklist screen", "Photo attachment mock", "Auto-sync banner"]),
      makeProject("MOB", 4, "Real-Time Delivery & Order Tracker", "Customer-facing order tracking UI with live timeline steps and notifications.", "intermediate", 18, ["React Native", "Supabase", "Motion"], ["Realtime subscriptions", "Accessible touch targets"], ["Order status timeline", "Support ticket drawer", "Pull-to-refresh feed"]),
      makeProject("MOB", 5, "Triwiilow Companion Portal App", "Authenticated intern companion app showing timeline, notifications, and profile.", "advanced", 22, ["Expo Router", "Supabase Auth", "TypeScript"], ["Secure token storage", "Role-gated mobile routes"], ["Email login screen", "Program overview cards", "Profile & settings tab"]),
      makeProject("MOB", 6, "Pomodoro & Deep Work Timer App", "Distraction-free focus timer with session logs, custom intervals, and haptic feedback.", "beginner", 10, ["React Native", "Expo", "TypeScript"], ["Background timer accuracy", "Haptic & audio feedback"], ["Configurable work/break timer", "Daily focus log", "Accessible controls"]),
      makeProject("MOB", 7, "Offline Flashcard & Spaced Repetition App", "Study deck mobile app implementing SM-2 spaced repetition with local SQLite storage.", "beginner", 12, ["Expo", "SQLite", "TypeScript"], ["Spaced repetition scheduling", "Swipe gesture UX"], ["Deck & card creator", "SM-2 review queue", "Mastery progress stats"]),
      makeProject("MOB", 8, "QR Code Event Check-In Scanner", "Camera-based QR ticket scanner verifying attendee passes against a REST API.", "intermediate", 14, ["Expo Camera", "TypeScript", "REST API"], ["Camera permissions UX", "Duplicate scan prevention"], ["QR scanner screen", "Instant valid/invalid banner", "Offline check-in cache"]),
      makeProject("MOB", 9, "Fitness & Workout Log Tracker", "Log sets, reps, and progressive overload charts with exercise history.", "intermediate", 16, ["React Native", "TypeScript", "Charts"], ["Nested workout state", "Progress chart rendering"], ["Workout template builder", "Active session logger", "Volume trend chart"]),
      makeProject("MOB", 10, "Community Forum & Q&A Mobile Client", "Threaded discussion mobile app with optimistic replies, bookmarks, and search.", "intermediate", 16, ["Expo Router", "TypeScript", "REST API"], ["Optimistic UI updates", "Infinite scroll pagination"], ["Searchable question feed", "Threaded reply view", "Saved bookmarks tab"]),
      makeProject("MOB", 11, "Biometric-Protected Secure Notes Vault", "Encrypted local notes app gated by FaceID/TouchID / device PIN via Expo LocalAuthentication.", "advanced", 18, ["Expo SecureStore", "LocalAuthentication"], ["Device-level biometric auth", "Zero-plaintext storage"], ["Biometric unlock gate", "Encrypted note CRUD", "Auto-lock on background"]),
      makeProject("MOB", 12, "Multi-Language Localization & Accessibility App", "Mobile app supporting RTL layouts, i18n switching, and screen-reader labels.", "advanced", 16, ["React Native", "i18next", "TypeScript"], ["RTL layout mirroring", "Dynamic font scaling"], ["Instant language switcher", "Screen-reader audit pass", "RTL-tested screens"]),
    ],
  },
  {
    slug: "artificial-intelligence",
    name: "Artificial Intelligence",
    tagline: "LLM applications, RAG pipelines, evaluations, and agentic workflows",
    description:
      "Build practical AI systems with structured outputs, retrieval-augmented generation, tool calling, guardrails, and automated evaluation benchmarks.",
    icon_name: "Bot",
    accent_color: "#FBBC05",
    difficulty: "intermediate",
    duration_days: 45,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["Python / TypeScript", "LLM APIs", "RAG", "Embeddings", "Vector Search", "AI Evals"],
    eligibility_text: "Intermediate Python or TypeScript coding skills.",
    projects: [
      makeProject("AI", 1, "Structured Data Extractor", "Convert unstructured resumes and invoices into strict validated JSON schemas.", "beginner", 10, ["Python", "Pydantic", "LLM API"], ["Schema-constrained prompting", "Validation retries"], ["JSON schema enforcement", "Confidence flags", "Batch export"]),
      makeProject("AI", 2, "Document Q&A with Citations (RAG)", "Index PDF/Markdown docs into vector chunks and answer queries with exact source citations.", "intermediate", 16, ["Python", "pgvector", "Embeddings"], ["Chunking strategies", "Grounded citation prompts"], ["Document ingestion script", "Top-k hybrid retrieval", "Inline page/chunk citations"]),
      makeProject("AI", 3, "Semantic FAQ & Support Triage Bot", "Classify incoming support tickets by urgency/category and draft grounded replies.", "intermediate", 14, ["TypeScript", "Zod", "LLM API"], ["Intent classification", "Escalation thresholds"], ["Category & priority classifier", "Knowledge-grounded draft", "Low-confidence handoff"]),
      makeProject("AI", 4, "SQL Query Assistant with Read-Only Guard", "Translate natural language analytics questions into safe read-only PostgreSQL queries.", "intermediate", 16, ["Python", "PostgreSQL", "SQLParser"], ["AST/keyword read-only validation", "Schema context injection"], ["Schema-aware query synthesis", "Select-only AST guard", "Result table formatting"]),
      makeProject("AI", 5, "Automated Evaluation Harness", "Benchmark prompt versions against golden test cases for accuracy, latency, and cost.", "intermediate", 16, ["Python", "Pytest", "JSONL"], ["Deterministic & LLM-as-judge evals", "Regression tracking"], ["Golden dataset runner", "Pass-rate diff report", "Latency & token metrics"]),
      makeProject("AI", 6, "Meeting Transcript Action-Item Agent", "Extract owners, deadlines, risks, and executive summaries from long transcripts.", "intermediate", 12, ["Python", "Map-Reduce Summarization"], ["Long-context chunking", "Structured task extraction"], ["Speaker-attributed actions", "Markdown/JSON export", "Duplicate merge"]),
      makeProject("AI", 7, "Code Review & Security Lint Assistant", "Analyze pull request diffs for bug patterns, secret leaks, and test gaps.", "intermediate", 16, ["TypeScript", "Git Diff", "LLM API"], ["Diff hunk parsing", "Actionable inline suggestions"], ["Diff parser & rule checks", "Severity-tagged findings", "CI summary output"]),
      makeProject("AI", 8, "Multi-Step Research Synthesizer", "Agentic workflow that decomposes questions, gathers local/web sources, and cites claims.", "advanced", 20, ["Python", "Tool Calling"], ["Planner-executor loop", "Source verification"], ["Query decomposition", "Source citation checker", "Structured report output"]),
      makeProject("AI", 9, "Voice-to-Structured-Note Pipeline", "Transcribe audio recordings and convert spoken updates into formatted CRM notes.", "advanced", 16, ["Python", "Whisper / STT", "LLM API"], ["Audio chunking", "Entity normalization"], ["Transcript timestamps", "CRM field extraction", "Summary review UI"]),
      makeProject("AI", 10, "Prompt Injection & Guardrail Tester", "Defensive red-team harness testing input filters and system-prompt isolation.", "advanced", 18, ["Python", "Pytest"], ["Prompt injection patterns", "Output PII redaction"], ["Adversarial test suite", "PII/secret sanitizer", "Pass/fail security report"]),
      makeProject("AI", 11, "Hybrid Search Engine (BM25 + Dense Vectors)", "Combine lexical BM25 and vector cosine similarity using Reciprocal Rank Fusion.", "advanced", 18, ["Python", "pgvector", "Rank-BM25"], ["Hybrid retrieval scoring", "Recall@K evaluation"], ["BM25 + vector index", "RRF rank fusion", "Recall benchmark script"]),
      makeProject("AI", 12, "Multimodal Receipt & Form Analyzer", "Extract line items and totals from scanned receipts with math consistency checks.", "advanced", 18, ["Python", "Vision LLM", "Pydantic"], ["OCR/Vision extraction", "Arithmetic cross-validation"], ["Image upload pipeline", "Line-item totals check", "Discrepancy alerts"]),
      makeProject("AI", 13, "Personalized Learning Path Recommender", "Skill-gap diagnostic recommending ordered study modules from learner profiles.", "advanced", 16, ["TypeScript", "PostgreSQL"], ["Constraint-based planning", "Rubric alignment"], ["Skill diagnostic quiz", "Ordered roadmap builder", "Progress tracking"]),
      makeProject("AI", 14, "Agentic Customer Onboarding Assistant", "Stateful tool-calling assistant guiding users through multi-step setup checklists.", "advanced", 20, ["Next.js", "TypeScript", "Zod"], ["Tool-call state machines", "Safe confirmation steps"], ["Interactive chat & tool UI", "Step completion state", "Human fallback"]),
      makeProject("AI", 15, "Production AI Cost & Latency Observability Hub", "Telemetry middleware logging prompt tokens, cache hits, and error rates per feature.", "advanced", 20, ["Next.js", "PostgreSQL", "Recharts"], ["Telemetry instrumentation", "Cost anomaly detection"], ["Token & latency logger", "Per-model cost breakdown", "Alert threshold rules"]),
    ],
  },
  {
    slug: "machine-learning",
    name: "Machine Learning",
    tagline: "Supervised & unsupervised modeling, feature engineering, and MLOps",
    description:
      "Train, validate, explain, and deploy classical and deep machine learning models with rigorous cross-validation and reproducible pipelines.",
    icon_name: "BrainCircuit",
    accent_color: "#4285F4",
    difficulty: "intermediate",
    duration_days: 45,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["Scikit-learn", "XGBoost", "PyTorch", "Feature Engineering", "SHAP", "MLflow"],
    eligibility_text: "Python fundamentals and introductory linear algebra / probability.",
    projects: [
      makeProject("ML", 1, "House Price Regression Pipeline", "End-to-end Scikit-learn pipeline handling missing data, encoding, and Ridge/GBR tuning.", "beginner", 10, ["Python", "Scikit-learn", "Pandas"], ["Preventing data leakage", "Cross-validated RMSE"], ["Clean sklearn Pipeline", "Hyperparameter grid search", "Residual diagnostics"]),
      makeProject("ML", 2, "Customer Churn Prediction with Explainability", "Imbalanced classification model with ROC-AUC tuning and SHAP feature attributions.", "beginner", 14, ["Python", "XGBoost", "SHAP"], ["Class imbalance handling", "Global & local SHAP plots"], ["Precision-recall tradeoff", "SHAP summary report", "Threshold optimizer"]),
      makeProject("ML", 3, "Credit Risk Scoring Classifier", "Interpretable scorecard model with calibration curves and fairness slice checks.", "intermediate", 16, ["Python", "Scikit-learn", "Matplotlib"], ["Probability calibration", "Subgroup error analysis"], ["Logistic & tree comparison", "Calibration plot", "Model card summary"]),
      makeProject("ML", 4, "Customer Segmentation with Clustering", "RFM feature engineering and K-Means/HDBSCAN clustering with silhouette evaluation.", "intermediate", 14, ["Python", "Scikit-learn", "Seaborn"], ["Cluster validation metrics", "Persona profiling"], ["RFM feature builder", "Optimal-K analysis", "Segment action profiles"]),
      makeProject("ML", 5, "Time-Series Demand Forecasting", "Multi-horizon sales forecasting using lag features, LightGBM, and rolling backtests.", "intermediate", 16, ["Python", "LightGBM", "Statsmodels"], ["Temporal split hygiene", "MAPE/WAPE metrics"], ["Calendar & lag features", "Walk-forward validation", "Forecast confidence bands"]),
      makeProject("ML", 6, "Spam & Phishing Text Classifier", "TF-IDF + linear/transformer classifier with confusion matrix error breakdown.", "intermediate", 14, ["Python", "Scikit-learn", "NLTK"], ["Text preprocessing", "Precision-focused tuning"], ["TF-IDF pipeline", "False-positive audit", "Inference CLI"]),
      makeProject("ML", 7, "Anomaly Detection in Sensor Telemetry", "Unsupervised Isolation Forest & autoencoder flagging equipment drift.", "intermediate", 16, ["Python", "Scikit-learn", "PyTorch"], ["Unsupervised thresholding", "Precision@K evaluation"], ["Sliding-window features", "Isolation Forest baseline", "Alert visualization"]),
      makeProject("ML", 8, "Image Classification via Transfer Learning", "Fine-tuned ResNet/MobileNet classifier with data augmentation and Grad-CAM.", "intermediate", 18, ["Python", "PyTorch", "Torchvision"], ["Transfer learning", "Saliency visualization"], ["Training & val loop", "Confusion matrix", "Grad-CAM heatmaps"]),
      makeProject("ML", 9, "Recommendation Engine (Collaborative Filtering)", "Hybrid matrix factorization and item-similarity recommender evaluated by NDCG@10.", "advanced", 18, ["Python", "SciPy", "Implicit"], ["Cold-start fallbacks", "Ranking metrics (NDCG)"], ["Interaction matrix builder", "ALS / SVD trainer", "Top-N recommendation API"]),
      makeProject("ML", 10, "FastAPI Model Serving & Drift Monitor", "Serve serialized models via REST API while tracking feature distribution drift.", "advanced", 18, ["Python", "FastAPI", "Evidently / SciPy"], ["Schema-checked inference", "PSI drift detection"], ["Prediction REST endpoint", "Input drift check", "Latency logging"]),
      makeProject("ML", 11, "Named Entity Recognition (NER) Extractor", "Fine-tuned token classifier extracting custom domain entities from text.", "advanced", 18, ["Python", "HuggingFace", "PyTorch"], ["BIO tagging alignment", "Entity-level F1"], ["Tokenization alignment", "F1 evaluation per entity", "Batch inference script"]),
      makeProject("ML", 12, "Dynamic Pricing Elasticity Simulator", "Estimate price elasticity curves and simulate revenue-maximizing price points.", "advanced", 16, ["Python", "Statsmodels", "Scikit-learn"], ["Causal confounders awareness", "Constrained optimization"], ["Elasticity regression", "Scenario simulator", "Executive summary"]),
      makeProject("ML", 13, "Document Layout & OCR Classifier", "Classify scanned document categories combining OCR text and layout heuristics.", "advanced", 18, ["Python", "Tesseract/EasyOCR", "Scikit-learn"], ["Multimodal tabular+text features", "Confidence routing"], ["OCR preprocessing", "Multi-class classifier", "Low-confidence review queue"]),
      makeProject("ML", 14, "AutoML Experiment Tracker with MLflow", "Reproducible multi-model benchmark suite logging artifacts, metrics, and seeds.", "advanced", 16, ["Python", "MLflow", "Scikit-learn"], ["Experiment reproducibility", "Model registry stages"], ["Unified training runner", "MLflow metric logging", "Best-model promotion"]),
      makeProject("ML", 15, "Real-Time Fraud Scoring Pipeline", "Low-latency feature computation and ensemble scoring under strict latency budgets.", "advanced", 22, ["Python", "XGBoost", "FastAPI"], ["Streaming window features", "Cost-sensitive thresholds"], ["Velocity feature builder", "Calibrated fraud score", "Load-tested API"]),
    ],
  },
  {
    slug: "data-science",
    name: "Data Science",
    tagline: "Exploratory analysis, SQL analytics, experimentation, and storytelling",
    description:
      "Turn raw datasets into clear decisions through SQL analytics, statistical hypothesis testing, A/B experimentation, and executive visual storytelling.",
    icon_name: "BarChart3",
    accent_color: "#34A853",
    difficulty: "beginner",
    duration_days: 30,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["Python", "Pandas", "SQL", "Statistics", "A/B Testing", "Data Visualization"],
    eligibility_text: "Comfort with spreadsheets or introductory Python.",
    projects: [
      makeProject("DS", 1, "E-commerce Revenue & Cohort Analysis", "Clean order logs and compute retention cohorts, LTV, and repeat-purchase curves.", "beginner", 10, ["Python", "Pandas", "Matplotlib"], ["Cohort heatmaps", "Data cleaning discipline"], ["Missing-value audit", "Monthly retention matrix", "Actionable insights memo"]),
      makeProject("DS", 2, "SQL Business Intelligence Case Study", "Write complex window-function and CTE queries to answer product growth questions.", "beginner", 10, ["PostgreSQL", "SQL"], ["Window functions & CTEs", "Funnel conversion queries"], ["10+ analytical SQL queries", "Query performance notes", "Summary deck"]),
      makeProject("DS", 3, "A/B Experimentation & Power Analysis", "Design sample size power calculations and evaluate conversion tests with p-values & CIs.", "intermediate", 14, ["Python", "SciPy", "Statsmodels"], ["Statistical power & MDE", "Confidence intervals"], ["Power calculator script", "Two-proportion z-test", "SRM sanity check"]),
      makeProject("DS", 4, "SaaS Funnel & Drop-off Diagnostics", "Analyze user event telemetry to pinpoint onboarding friction and activation drivers.", "intermediate", 14, ["Python", "Pandas", "Plotly"], ["Event sessionization", "Activation correlation"], ["Funnel stage chart", "Time-to-value distribution", "Product recommendations"]),
      makeProject("DS", 5, "Public Health & Socioeconomic Explorer", "Combine multi-source CSV datasets to visualize regional trends cleanly.", "beginner", 12, ["Python", "Pandas", "Seaborn"], ["Normalization per-capita", "Misleading chart avoidance"], ["Data join & validation", "Interactive charts", "Methodology notes"]),
      makeProject("DS", 6, "Supply Chain Delivery Delay Audit", "Analyze shipping routes, carrier reliability, and seasonal SLA breaches.", "intermediate", 14, ["Python", "Pandas", "SQL"], ["SLA percentile metrics", "Root-cause segmentation"], ["Carrier delay heatmap", "Outlier investigation", "SLA improvement targets"]),
      makeProject("DS", 7, "Marketing Attribution Comparison", "Compare first-touch, last-touch, and time-decay channel attribution models.", "intermediate", 14, ["Python", "Pandas"], ["Channel path modeling", "ROAS comparison"], ["Touchpoint path parser", "Attribution comparison table", "Budget reallocation brief"]),
      makeProject("DS", 8, "Survey & Sentiment Quantitative Report", "Analyze mixed Likert-scale and open-text customer feedback into prioritized themes.", "intermediate", 12, ["Python", "Pandas", "NLTK"], ["Weighted survey metrics", "Topic clustering"], ["NPS breakdown by segment", "Keyword theme chart", "Executive summary"]),
      makeProject("DS", 9, "Energy Consumption Forecasting EDA", "Decompose seasonality, weather correlations, and peak demand profiles.", "intermediate", 14, ["Python", "Statsmodels", "Plotly"], ["Seasonal decomposition", "Correlation vs causation"], ["Hourly/weekly heatmaps", "Weather regression check", "Peak-load insights"]),
      makeProject("DS", 10, "Financial Portfolio Risk Dashboard", "Compute Sharpe ratio, max drawdown, and asset correlation matrices.", "advanced", 16, ["Python", "NumPy", "Pandas"], ["Volatility & drawdown math", "Correlation matrices"], ["Return & drawdown charts", "Covariance heatmap", "Portfolio comparison"]),
      makeProject("DS", 11, "Automated Data Quality Profiler", "Build a reusable profiling script checking schema drift, nulls, and distribution shifts.", "advanced", 16, ["Python", "Pandas", "JSON"], ["Automated assertion rules", "HTML/Markdown reporting"], ["Null & uniqueness checks", "Range/regex validators", "JSON quality report"]),
      makeProject("DS", 12, "End-to-End Capstone Executive Brief", "Formulate a domain hypothesis, run statistical validation, and deliver a decision brief.", "advanced", 20, ["Python", "SQL", "Recharts/Plotly"], ["Reproducible notebooks", "Executive storytelling"], ["Clean SQL/Python repo", "Visual narrative report", "Limitations & next steps"]),
      makeProject("DS", 13, "Customer Lifetime Value (CLV) Modeling", "Estimate 12-month customer value across acquisition channels using historical order cohorts.", "intermediate", 14, ["Python", "Pandas", "Lifetimes/SciPy"], ["Cohort LTV curves", "Payback period math"], ["Channel LTV comparison", "CAC payback chart", "Retention sensitivity table"]),
      makeProject("DS", 14, "Product Recommendation & Basket Affinity EDA", "Compute market-basket support, confidence, and lift to uncover cross-sell bundles.", "intermediate", 14, ["Python", "Pandas", "MLxtend"], ["Association rule mining", "Filtering spurious lift"], ["Co-occurrence matrix", "Top-10 bundle rules", "Merchandising brief"]),
      makeProject("DS", 15, "Automated Weekly KPI Reporting Pipeline", "Generate reproducible HTML/PDF analytics reports from PostgreSQL views on a schedule.", "advanced", 16, ["Python", "PostgreSQL", "Jinja2"], ["Automated data validation", "Clean executive visuals"], ["SQL KPI view queries", "Rendered HTML/PDF report", "Anomaly callout section"]),
    ],
  },
  {
    slug: "cybersecurity",
    name: "Cybersecurity",
    tagline: "Defensive security, authorized labs, AppSec auditing, and SOC analysis",
    description:
      "Master defensive security engineering, OWASP Top 10 remediation, log forensics, IAM hardening, and incident response inside authorized sandbox environments.",
    icon_name: "Shield",
    accent_color: "#EA4335",
    difficulty: "intermediate",
    duration_days: 30,
    required_projects_count: 4,
    credential_type: "project_training",
    skills_covered: ["OWASP AppSec", "Defensive Hardening", "SIEM / Log Analysis", "IAM & RLS", "Incident Response"],
    eligibility_text: "Basic networking and Linux command-line fundamentals. Strict ethical & authorized-systems policy applies.",
    projects: [
      makeProject("SEC", 1, "OWASP Top 10 Vulnerable Demo Remediation", "Audit a deliberately vulnerable local sandbox app and patch SQLi, XSS, and IDOR flaws.", "beginner", 12, ["TypeScript/Python", "OWASP", "Sandbox"], ["Root-cause remediation", "Parameterized queries & escaping"], ["Vulnerability audit report", "Code patches in local sandbox", "Regression security tests"]),
      makeProject("SEC", 2, "Security Headers & CSP Hardening Analyzer", "Build a defensive audit tool inspecting TLS, HSTS, CSP, and cookie security flags.", "beginner", 10, ["Python", "HTTP Security"], ["CSP directive design", "Cookie SameSite/HttpOnly rules"], ["Header policy scorer", "Actionable fix suggestions", "JSON report export"]),
      makeProject("SEC", 3, "Linux Server Hardening Baseline Script", "Create an idempotent defensive checklist verifying SSH config, firewall rules, and permissions.", "intermediate", 12, ["Bash", "Python", "Linux Sandbox"], ["Least-privilege permissions", "CIS benchmark basics"], ["Read-only audit mode", "CIS-aligned checks", "Remediation guide"]),
      makeProject("SEC", 4, "SOC Log Forensics & Brute-Force Detector", "Parse authentication logs in an isolated lab to detect credential-stuffing patterns.", "intermediate", 14, ["Python", "Regex", "SIEM Concepts"], ["IOC correlation", "Alert threshold tuning"], ["SSH/Web auth log parser", "Anomaly timeline", "Incident triage summary"]),
      makeProject("SEC", 5, "Secret & Credential Leak Scanner", "Pre-commit defensive scanner catching accidental API keys, tokens, and private keys.", "intermediate", 12, ["Python", "Regex", "Entropy Checks"], ["Shannon entropy scanning", "Pre-commit hook integration"], ["Pattern + entropy detector", "Allowlist config", "CI exit-code support"]),
      makeProject("SEC", 6, "Database Row-Level Security (RLS) Policy Suite", "Design and verify multi-tenant PostgreSQL RLS policies preventing horizontal access.", "intermediate", 14, ["PostgreSQL", "RLS", "Pytest/Vitest"], ["Zero-trust DB access", "Automated cross-tenant tests"], ["RLS migration scripts", "Negative access test cases", "Policy matrix doc"]),
      makeProject("SEC", 7, "Secure File Upload Validation Gateway", "Implement magic-byte signature verification, size caps, and safe filename sanitization.", "intermediate", 12, ["TypeScript", "Node.js", "Security"], ["Magic-byte verification", "Path traversal prevention"], ["MIME vs magic-byte check", "Quarantine/reject handling", "Unit test suite"]),
      makeProject("SEC", 8, "Dependency & SBOM Vulnerability Tracker", "Generate CycloneDX SBOMs and prioritize CVE remediations by reachability.", "advanced", 14, ["Python", "SBOM", "OSV API"], ["Supply-chain visibility", "Risk-based triage"], ["Lockfile parser", "OSV advisory lookup", "Prioritized remediation report"]),
      makeProject("SEC", 9, "Phishing Email Header & SPF/DKIM Analyzer", "Defensive parser inspecting email headers, SPF, DKIM, and DMARC alignment safely.", "advanced", 14, ["Python", "Email Parsing"], ["SPF/DKIM/DMARC verification", "Spoofing indicators"], ["Raw .eml header parser", "Alignment verdict", "Analyst summary"]),
      makeProject("SEC", 10, "Incident Response Playbook & Tabletop Simulation", "Document detection, containment, eradication, and post-mortem runbooks for a simulated breach.", "advanced", 16, ["Blue Team", "NIST IR Framework"], ["NIST IR lifecycle", "Evidence preservation"], ["Containment checklist", "Timeline reconstruction", "Post-incident lessons report"]),
    ],
  },
  {
    slug: "cloud-computing",
    name: "Cloud Computing",
    tagline: "Scalable cloud architecture, IAM, serverless systems, and cost optimization",
    description:
      "Design resilient cloud architectures across compute, object storage, serverless functions, networking, IAM least privilege, and observability.",
    icon_name: "Cloud",
    accent_color: "#4285F4",
    difficulty: "intermediate",
    duration_days: 30,
    required_projects_count: 4,
    credential_type: "project_training",
    skills_covered: ["Cloud Architecture", "IAM", "Object Storage", "Serverless", "Terraform", "Cloudflare"],
    eligibility_text: "Basic Linux, networking, and web fundamentals.",
    projects: [
      makeProject("CLD", 1, "Static Edge Website with Cloudflare DNS & CDN", "Deploy a globally cached static site with custom headers, HTTPS, and cache rules.", "beginner", 8, ["Cloudflare", "DNS", "HTTPS"], ["DNS record architecture", "Edge caching headers"], ["DNS & SSL configuration", "Cache-control verification", "Architecture diagram"]),
      makeProject("CLD", 2, "Presigned Private Object Storage Service", "Build an API issuing short-lived signed upload/download URLs for private buckets.", "beginner", 10, ["TypeScript", "S3 / Supabase Storage"], ["Zero-public-bucket pattern", "Content-type constraints"], ["Signed URL endpoint", "Expiry enforcement", "Access audit log"]),
      makeProject("CLD", 3, "Serverless Image Thumbnail Pipeline", "Event-driven function resizing uploaded images and storing optimized WebP variants.", "intermediate", 14, ["Node.js/Python", "Serverless Functions"], ["Idempotent event triggers", "Memory-bounded processing"], ["Upload trigger handler", "Resize & format conversion", "Error retry handling"]),
      makeProject("CLD", 4, "Infrastructure-as-Code VPC & Compute Blueprint", "Define a reproducible multi-tier network, security groups, and compute stack with Terraform.", "intermediate", 16, ["Terraform", "IaC"], ["State management", "Least-privilege security groups"], ["Modular Terraform files", "Variable & output definitions", "terraform plan verification"]),
      makeProject("CLD", 5, "IAM Least-Privilege Policy Audit Tool", "Analyze JSON IAM policies to flag wildcard permissions and unused roles.", "intermediate", 12, ["Python", "IAM JSON"], ["Privilege escalation paths", "Policy minimization"], ["Policy linter script", "Wildcard risk report", "Least-privilege rewrite"]),
      makeProject("CLD", 6, "Managed PostgreSQL Backup & Restore Runbook", "Automate encrypted database snapshots and verify recovery time in a staging instance.", "intermediate", 14, ["PostgreSQL", "Bash", "Cloud Storage"], ["RPO/RTO planning", "Restore verification"], ["Backup script", "Checksum verification", "Tested restore log"]),
      makeProject("CLD", 7, "Multi-Region Health Check & Failover Design", "Design and simulate DNS health checks and graceful read-replica failover.", "intermediate", 14, ["Cloudflare", "DNS", "Architecture"], ["Latency vs failover routing", "Split-brain awareness"], ["Health probe setup", "Failover diagram", "Runbook documentation"]),
      makeProject("CLD", 8, "Serverless Scheduled Cron & Email Notifier", "Deploy scheduled background jobs with dead-letter monitoring and idempotency keys.", "intermediate", 12, ["TypeScript", "Cron", "Resend"], ["Idempotent scheduling", "Failure alerting"], ["Scheduled job handler", "Duplicate-send guard", "Execution logs"]),
      makeProject("CLD", 9, "Cloud Cost Optimization & FinOps Audit", "Build a script analyzing idle compute, unattached volumes, and storage tier savings.", "advanced", 14, ["Python", "FinOps"], ["Right-sizing metrics", "Storage lifecycle rules"], ["Utilization analyzer", "Savings recommendations", "Executive FinOps brief"]),
      makeProject("CLD", 10, "API Gateway with WAF Rate-Limiting Rules", "Configure edge WAF rules, geo/IP throttling, and bot mitigation headers.", "advanced", 14, ["Cloudflare WAF", "Next.js"], ["Rate-limiting thresholds", "False-positive tuning"], ["WAF rule configuration", "Load-test verification", "Security posture report"]),
      makeProject("CLD", 11, "Centralized Structured Logging & Alerting Stack", "Aggregate application logs with correlation IDs and automated error-rate alerts.", "advanced", 16, ["TypeScript", "OpenTelemetry / JSON Logs"], ["Request correlation IDs", "SLI/SLO alerting"], ["Structured logger middleware", "Error budget dashboard", "Alert rule config"]),
      makeProject("CLD", 12, "High-Availability Cloud Architecture Capstone", "Design a complete fault-tolerant SaaS deployment blueprint with cost & DR analysis.", "advanced", 18, ["Architecture", "Terraform", "Cloudflare"], ["CAP & availability math", "End-to-end resilience"], ["Architecture & sequence diagrams", "IaC starter", "DR & cost breakdown"]),
    ],
  },
  {
    slug: "devops",
    name: "DevOps",
    tagline: "CI/CD pipelines, Docker, Kubernetes basics, and release reliability",
    description:
      "Automate build, test, containerization, and zero-downtime deployment workflows with strong observability and rollback safety.",
    icon_name: "GitBranch",
    accent_color: "#34A853",
    difficulty: "intermediate",
    duration_days: 30,
    required_projects_count: 4,
    credential_type: "project_training",
    skills_covered: ["Docker", "GitHub Actions", "CI/CD", "Nginx", "Linux", "Monitoring"],
    eligibility_text: "Git proficiency and basic web application familiarity.",
    projects: [
      makeProject("DOP", 1, "Multi-Stage Dockerized Web Application", "Containerize a Next.js + API app with non-root user, minimal image size, and healthchecks.", "beginner", 10, ["Docker", "Docker Compose"], ["Multi-stage builds", "Container least privilege"], ["Optimized Dockerfile", "Compose stack with Postgres", "Healthcheck verification"]),
      makeProject("DOP", 2, "CI Pipeline with Automated Quality Gates", "GitHub Actions workflow running typecheck, lint, unit tests, and build caching.", "beginner", 10, ["GitHub Actions", "Node/Python"], ["Fast cached CI jobs", "Branch protection gates"], ["Workflow YAML", "Matrix test run", "PR status checks"]),
      makeProject("DOP", 3, "Nginx Reverse Proxy & TLS Termination Lab", "Configure Nginx with gzip/brotli, rate limits, upstream healthchecks, and SSL.", "intermediate", 12, ["Nginx", "Docker", "TLS"], ["Reverse proxy headers", "Upstream failover"], ["nginx.conf with security headers", "Rate-limit zone", "Load test log"]),
      makeProject("DOP", 4, "Zero-Downtime Blue/Green Deployment Script", "Automate swapping live traffic between blue and green containers after smoke tests.", "intermediate", 14, ["Docker", "Bash", "Nginx"], ["Atomic traffic cutover", "Instant rollback"], ["Deploy & rollback scripts", "Automated smoke check", "Demo walkthrough"]),
      makeProject("DOP", 5, "Container Security & Image Vulnerability Gate", "Integrate Trivy/Grype scanning into CI to block critical CVE container releases.", "intermediate", 12, ["GitHub Actions", "Trivy", "Docker"], ["Image layer hygiene", "Severity policy gates"], ["Trivy CI workflow", "Base image upgrade diff", "Scan report artifact"]),
      makeProject("DOP", 6, "Prometheus & Grafana Observability Stack", "Monitor app latency, CPU/memory, and HTTP 5xx rates via Docker Compose dashboards.", "intermediate", 16, ["Prometheus", "Grafana", "Docker"], ["RED metrics (Rate, Errors, Duration)", "Alert rules"], ["Metrics endpoint instrumentation", "Grafana dashboard JSON", "Alert rule test"]),
      makeProject("DOP", 7, "Kubernetes Deployment & Autoscaling Manifests", "Package a stateless app and worker with readiness probes, ConfigMaps, and HPA.", "advanced", 18, ["Kubernetes", "Helm/Kustomize"], ["Liveness vs readiness probes", "Resource limits & HPA"], ["Deployment & Service YAML", "HPA configuration", "Local kind/minikube proof"]),
      makeProject("DOP", 8, "Automated Database Migration Pipeline", "Run forward-only PostgreSQL migrations safely in CI/CD with lock timeouts.", "advanced", 14, ["PostgreSQL", "GitHub Actions"], ["Zero-downtime schema changes", "Migration lock safety"], ["Migration runner workflow", "Dry-run validation", "Rollback strategy doc"]),
      makeProject("DOP", 9, "Secrets Rotation & Environment Parity Setup", "Implement clean env validation, secret scanning, and staging/prod parity checks.", "advanced", 12, ["Zod", "GitHub Actions"], ["Fail-fast env validation", "Zero-secret-in-git hygiene"], ["Env schema validator", "Secret scan action", "Team onboarding guide"]),
      makeProject("DOP", 10, "Release Automation & Semantic Versioning Pipeline", "Automate changelogs, git tags, container tags, and release notes on merge.", "advanced", 14, ["GitHub Actions", "Conventional Commits"], ["Deterministic release artifacts", "Automated changelogs"], ["Release workflow YAML", "Generated changelog sample", "Signed tag verification"]),
      makeProject("DOP", 11, "Local Kubernetes Ingress & TLS Lab", "Configure Ingress routing, path-based services, and self-signed TLS inside kind/minikube.", "intermediate", 14, ["Kubernetes", "NGINX Ingress"], ["Ingress path routing", "TLS secret management"], ["Ingress manifest YAML", "Multi-service routing test", "Troubleshooting runbook"]),
      makeProject("DOP", 12, "Automated Smoke-Test & Rollback Gate", "Run post-deploy HTTP & healthcheck assertions and auto-revert on failure.", "advanced", 16, ["GitHub Actions", "Bash", "Docker"], ["Post-deploy verification", "Automated rollback triggers"], ["Smoke test script", "Auto-rollback workflow", "Incident alert output"]),
    ],
  },
  {
    slug: "ui-ux-design",
    name: "UI/UX Design",
    tagline: "Design systems, user research, wireframing, and interactive prototypes",
    description:
      "Design human-centered digital products through structured user research, Swiss typographic hierarchy, scalable Figma component libraries, and usability testing.",
    icon_name: "Palette",
    accent_color: "#EA4335",
    difficulty: "beginner",
    duration_days: 30,
    required_projects_count: 4,
    credential_type: "project_training",
    skills_covered: ["Figma", "Design Systems", "Wireframing", "Prototyping", "UX Research", "Accessibility"],
    eligibility_text: "Curiosity for visual design and digital product problem-solving.",
    projects: [
      makeProject("UX", 1, "Brand Design System & Token Guide", "Create typography scales, 4-color semantic tokens, spacing grids, and core UI states.", "beginner", 10, ["Figma", "Design Tokens"], ["Typographic scale", "Accessible contrast ratios"], ["Color & type styles", "Button/input/badge variants", "Usage guidelines"]),
      makeProject("UX", 2, "SaaS Landing Page Redesign Case Study", "Audit an existing cluttered landing page and craft a clear Swiss-editorial redesign.", "beginner", 12, ["Figma", "Information Architecture"], ["Visual hierarchy", "Conversion CTA clarity"], ["Before/after heuristic audit", "Desktop & mobile frames", "Interactive prototype"]),
      makeProject("UX", 3, "Mobile Banking / Expense App UX Flow", "Design end-to-end onboarding, transfer, and analytics flows for a fintech mobile app.", "intermediate", 16, ["Figma", "Mobile UX"], ["Thumb-zone ergonomics", "Error & empty states"], ["User journey map", "12+ connected screens", "Clickable Figma prototype"]),
      makeProject("UX", 4, "Student Learning Portal Dashboard UI", "Design a clean multi-role learning dashboard with progress indicators and submission modals.", "intermediate", 16, ["Figma", "Dashboard UX"], ["Data density balance", "Collapsible navigation"], ["Sidebar & overview cards", "Project detail & submit flow", "Mobile responsive views"]),
      makeProject("UX", 5, "E-commerce Checkout Friction Audit & Prototype", "Identify checkout abandonment points and design a streamlined 3-step checkout.", "intermediate", 14, ["Figma", "Usability Testing"], ["Form UX optimization", "Trust & clarity cues"], ["Heuristic evaluation", "Redesigned checkout flow", "5-user test synthesis"]),
      makeProject("UX", 6, "Accessible Form & Validation Pattern Kit", "Design inclusive forms supporting screen readers, inline hints, and high-contrast states.", "intermediate", 12, ["Figma", "WCAG 2.2"], ["WCAG AA contrast", "Focus ring visibility"], ["Form state matrix", "Error recovery copy", "Annotation specs"]),
      makeProject("UX", 7, "AI Assistant Chat & Tool-Use Interface", "Design transparent AI citation cards, loading states, and human handoff controls.", "advanced", 16, ["Figma", "AI UX Patterns"], ["Trust & citation visibility", "Streaming state feedback"], ["Prompt & response patterns", "Source citation drawer", "Interactive prototype"]),
      makeProject("UX", 8, "Admin Analytics & RBAC Management Console", "Design complex data tables, role permission matrices, and audit log drawers.", "advanced", 18, ["Figma", "Enterprise UX"], ["Complex table ergonomics", "Destructive action confirmation"], ["Analytics overview", "Role-permission matrix UI", "Responsive table specs"]),
      makeProject("UX", 9, "Cross-Platform Responsive Design Handoff", "Prepare pixel-accurate auto-layout frames and redlines ready for React/Tailwind developers.", "advanced", 14, ["Figma", "Auto Layout", "Dev Mode"], ["Auto-layout responsiveness", "Token naming parity"], ["3 breakpoint layouts", "Component prop specs", "Developer handoff doc"]),
      makeProject("UX", 10, "End-to-End Product Design Capstone", "Conduct user interviews, synthesize personas, prototype a full product, and run usability tests.", "advanced", 22, ["Figma", "UX Research"], ["Research-to-UI synthesis", "Iterative usability validation"], ["Research insights deck", "Full interactive prototype", "Usability test report"]),
      makeProject("UX", 11, "Design System Dark & Light Theme Parity", "Extend an existing component library with semantic dark-surface tokens and elevation rules.", "intermediate", 14, ["Figma", "Design Tokens"], ["Surface hierarchy in dark UI", "Contrast parity"], ["Light/dark token table", "20+ themed components", "Accessibility check"]),
      makeProject("UX", 12, "Micro-Interaction & Motion Specification Kit", "Document easing curves, transition durations, and reduced-motion fallbacks for engineering.", "intermediate", 12, ["Figma", "Smart Animate"], ["Purposeful UI motion", "Prefers-reduced-motion"], ["Prototype transitions", "Timing & easing spec", "Reduced-motion alternatives"]),
    ],
  },
  {
    slug: "digital-marketing",
    name: "Digital Marketing",
    tagline: "SEO, paid acquisition funnels, analytics attribution, and growth strategy",
    description:
      "Plan, launch, and measure ethical, data-driven growth campaigns across technical SEO, search ads, conversion rate optimization, and email automation.",
    icon_name: "TrendingUp",
    accent_color: "#34A853",
    difficulty: "beginner",
    duration_days: 30,
    required_projects_count: 4,
    credential_type: "project_training",
    skills_covered: ["Technical SEO", "Google Analytics", "Performance Ads", "CRO", "Email Funnels", "Copywriting"],
    eligibility_text: "Strong written communication and analytical curiosity.",
    projects: [
      makeProject("DM", 1, "Technical SEO & On-Page Audit", "Audit a live website's crawlability, meta tags, Core Web Vitals, and schema markup.", "beginner", 10, ["SEO", "Lighthouse", "Schema.org"], ["Search intent mapping", "Technical crawl diagnostics"], ["Prioritized issue sheet", "Rewritten meta tags", "Structured data plan"]),
      makeProject("DM", 2, "Keyword Cluster & Content Pillar Strategy", "Build a 90-day search content map targeting commercial and informational intent.", "beginner", 10, ["Keyword Research", "Content SEO"], ["Topic authority clustering", "Cannibalization avoidance"], ["50+ clustered keywords", "6 article briefs", "Internal linking map"]),
      makeProject("DM", 3, "Landing Page Conversion Rate Optimization (CRO)", "Analyze hero messaging, social proof placement, and form friction with A/B hypotheses.", "intermediate", 12, ["CRO", "Copywriting"], ["Value proposition clarity", "Hypothesis prioritization"], ["Wireframe copy rewrite", "3 A/B test briefs", "Success metric plan"]),
      makeProject("DM", 4, "Search & Social Paid Campaign Blueprint", "Structure ad groups, negative keywords, budget splits, and ad copy variants.", "intermediate", 12, ["Google Ads", "Meta Ads"], ["Funnel-stage targeting", "CAC/ROAS unit economics"], ["Campaign hierarchy sheet", "10 ad copy variants", "UTM naming standard"]),
      makeProject("DM", 5, "GA4 Event Tracking & Funnel Plan", "Design a clean event taxonomy tracking signups, enquiries, and drop-off points.", "intermediate", 12, ["GA4", "Tag Manager"], ["Clean event naming", "Conversion attribution"], ["Tracking spec sheet", "Funnel dashboard mockup", "QA checklist"]),
      makeProject("DM", 6, "Lifecycle Email Automation Sequence", "Write and map a 5-email onboarding and lead-nurture sequence with segmentation rules.", "intermediate", 10, ["Email Marketing", "Copywriting"], ["Deliverability hygiene", "Behavioral triggers"], ["Trigger flowchart", "5 email drafts + subject tests", "Unsubscribe compliance"]),
      makeProject("DM", 7, "Competitor Digital Positioning Audit", "Benchmark 4 competitors across messaging, SEO footprint, and creative angles.", "intermediate", 12, ["Market Research", "Positioning"], ["Differentiation mapping", "Gap identification"], ["Comparison matrix", "Messaging opportunities", "Executive summary"]),
      makeProject("DM", 8, "B2B Lead Magnet & LinkedIn Funnel", "Design a downloadable guide funnel from LinkedIn organic posts to enquiry form.", "intermediate", 12, ["B2B Marketing", "LinkedIn"], ["B2B lead qualification", "Multi-touch nurturing"], ["Lead magnet outline", "5 launch posts", "Landing copy"]),
      makeProject("DM", 9, "Attribution & Marketing Mix Evaluation", "Evaluate multi-channel spend efficiency and propose a rebalanced monthly budget.", "advanced", 14, ["Analytics", "Spreadsheets"], ["Marginal CPA analysis", "Channel incrementality"], ["Budget model spreadsheet", "KPI review deck", "Next-quarter forecast"]),
      makeProject("DM", 10, "Full-Funnel Growth Capstone Proposal", "Deliver a complete 90-day digital growth strategy for a real or simulated tech agency.", "advanced", 18, ["Full-Funnel Growth"], ["Integrated SEO + Paid + CRO", "Realistic forecasting"], ["90-day roadmap", "Budget & KPI model", "Client presentation PDF"]),
    ],
  },
  {
    slug: "social-media-management",
    name: "Social Media Management",
    tagline: "Editorial calendars, brand voice, community growth, and analytics",
    description:
      "Manage brand channels strategically—crafting consistent content pillars, high-engagement carousels and short videos, and monthly performance reviews.",
    icon_name: "Share2",
    accent_color: "#EA4335",
    difficulty: "beginner",
    duration_days: 30,
    required_projects_count: 4,
    credential_type: "project_training",
    skills_covered: ["Content Strategy", "Copywriting", "Carousel Design", "Community Management", "Analytics"],
    eligibility_text: "Creative mindset and familiarity with major social platforms.",
    projects: [
      makeProject("SMM", 1, "Brand Voice & Content Pillar Playbook", "Define tone of voice, 4 editorial pillars, visual rules, and posting cadence for a brand.", "beginner", 8, ["Brand Strategy", "Copywriting"], ["Consistent brand voice", "Audience persona alignment"], ["Tone & do/don't guide", "4 content pillars", "Bio & profile optimization"]),
      makeProject("SMM", 2, "30-Day Multi-Platform Content Calendar", "Plan a full month of posts across Instagram, LinkedIn, and YouTube Shorts.", "beginner", 10, ["Editorial Planning", "Notion/Sheets"], ["Platform-native formatting", "Campaign pacing"], ["30-day calendar sheet", "Hooks & CTA bank", "Hashtag/keyword groupings"]),
      makeProject("SMM", 3, "High-Retention Educational Carousel Series", "Script and design 5 swipeable carousels breaking down technical/business topics.", "intermediate", 12, ["Carousel Design", "Figma/Canva"], ["Slide-1 hook craft", "Visual pacing"], ["5 complete carousels", "Caption copy", "Alt-text accessibility"]),
      makeProject("SMM", 4, "Short-Form Reel & Shorts Script Pack", "Write 8 short-form vertical video scripts with visual cues, B-roll notes, and hooks.", "intermediate", 12, ["Short-Form Scripting", "Storyboarding"], ["3-second hook retention", "Visual storytelling"], ["8 formatted scripts", "Shot/B-roll checklist", "On-screen text timing"]),
      makeProject("SMM", 5, "LinkedIn Founder & Brand Thought Leadership", "Ghostwrite 6 structured LinkedIn posts blending storytelling, frameworks, and insights.", "intermediate", 10, ["B2B Copywriting", "LinkedIn"], ["Narrative formatting", "Credible authority without fluff"], ["6 polished posts", "Comment engagement prompts", "Profile banner copy"]),
      makeProject("SMM", 6, "Community Engagement & Crisis Response Guide", "Build response templates for FAQs, feedback, partnerships, and reputation risks.", "intermediate", 10, ["Community Ops"], ["Empathetic moderation", "Escalation workflows"], ["DM/comment response bank", "Escalation matrix", "Moderation policy"]),
      makeProject("SMM", 7, "Creator & UGC Collaboration Brief", "Draft a structured creator brief with deliverables, usage rights, and creative guardrails.", "intermediate", 10, ["UGC Ops", "Briefing"], ["Clear creative direction", "Usage rights clarity"], ["2-page creator brief", "Shot list & dos/don'ts", "Review rubric"]),
      makeProject("SMM", 8, "Social Listening & Trend Adaptation Report", "Identify 5 relevant industry conversations and pitch authentic brand responses.", "intermediate", 10, ["Social Listening"], ["Brand-fit trend filtering", "Speed vs relevance"], ["Trend evaluation table", "3 rapid-response drafts", "Risk check"]),
      makeProject("SMM", 9, "Monthly Social Analytics & Optimization Deck", "Analyze reach, saves, shares, watch-time, and link clicks to refine next month's plan.", "advanced", 12, ["Social Analytics"], ["Vanity vs actionable metrics", "Format iteration"], ["KPI summary report", "Top/bottom post teardown", "Next-month experiments"]),
      makeProject("SMM", 10, "Full Brand Social Launch Campaign", "Execute an end-to-end 2-week launch campaign toolkit with assets, calendar, and KPIs.", "advanced", 16, ["Campaign Management"], ["Cross-format cohesion", "Launch momentum"], ["Campaign strategy brief", "Ready-to-publish asset pack", "Tracking & reporting sheet"]),
    ],
  },
  {
    slug: "video-editing",
    name: "Video Editing",
    tagline: "Story pacing, motion graphics, UI callouts, sound design, and color",
    description:
      "Develop professional post-production craft across short-form vertical reels, SaaS product explainers, sound mixing, and clean motion typography.",
    icon_name: "Film",
    accent_color: "#FBBC05",
    difficulty: "beginner",
    duration_days: 30,
    required_projects_count: 4,
    credential_type: "project_training",
    skills_covered: ["Video Pacing", "Motion Graphics", "Color Correction", "Audio Mixing", "Short-Form Edits"],
    eligibility_text: "Access to any non-linear editor (Premiere Pro, DaVinci Resolve, CapCut, or After Effects).",
    projects: [
      makeProject("VID", 1, "60-Second Dynamic Hook & Story Cut", "Edit raw talking-head footage into a tight 60-second vertical story with clean J/L cuts.", "beginner", 8, ["DaVinci Resolve / Premiere"], ["Pacing & silence removal", "J-cuts & L-cuts"], ["1080x1920 vertical export", "Clean voice EQ", "Project timeline screenshot"]),
      makeProject("VID", 2, "Kinetic Typography & Motion Callout Reel", "Create a 30-second rhythmic typography promo aligned to brand colors and music beats.", "beginner", 10, ["After Effects / Resolve Fusion"], ["Easing & motion curves", "Beat synchronization"], ["30s motion export", "Brand-palette consistency", "Keyframe curve breakdown"]),
      makeProject("VID", 3, "SaaS Product UI Walkthrough Explainer", "Combine screen recordings, 3D/2.5D zoom callouts, and voiceover into a crisp product demo.", "intermediate", 14, ["Screen Recording", "Motion Graphics"], ["Cursor emphasis & zooms", "Clarity at mobile size"], ["60-90s explainer video", "Clean UI zoom callouts", "Subtitle .srt file"]),
      makeProject("VID", 4, "UGC Ad Multi-Hook Edit Variations", "Produce 1 core product video with 3 distinct 3-second opening hooks for ad testing.", "intermediate", 12, ["Short-Form Ads", "Sound Design"], ["Hook testing structure", "Retention pacing"], ["3 exported hook variants", "Burned-in captions", "Hook rationale note"]),
      makeProject("VID", 5, "Audio Cleanup, Dialogue Mixing & SFX Layering", "Rescue noisy dialogue and layer subtle whooshes, risers, and ducked background music.", "intermediate", 10, ["Audio Mixing", "LUFS Loudness"], ["Dialogue clarity (-14 LUFS)", "Music ducking"], ["Before/after audio demo", "Mixed video export", "Track layout screenshot"]),
      makeProject("VID", 6, "Color Correction & Cinematic Look Matching", "Balance exposure/skin tones across mismatched camera clips and apply a cohesive grade.", "intermediate", 12, ["Color Grading", "Scopes"], ["Waveform & vectorscope reading", "Shot matching"], ["Matched multi-clip sequence", "Before/after stills", "Grade node/effect notes"]),
      makeProject("VID", 7, "YouTube Long-Form Intro & Chapter Package", "Edit a 3-5 minute educational segment with animated lower-thirds and B-roll.", "intermediate", 16, ["Long-Form Editing", "Motion Templates"], ["Retention resets every 20-30s", "B-roll relevance"], ["16:9 1080p master", "Reusable lower-third MOGRT", "Chapter timestamps"]),
      makeProject("VID", 8, "Podcast Video Multi-Cam & Clip Extraction", "Sync 2-angle conversation footage and extract 3 punchy vertical social highlights.", "intermediate", 14, ["Multi-Cam Sync", "Social Clips"], ["Multi-cam switching rhythm", "Speaker framing"], ["2-minute multi-cam cut", "3 vertical clips", "Audio loudness report"]),
      makeProject("VID", 9, "3D Glass UI Floating Motion Sequence", "Animate layered UI cards in 2.5D/3D space with depth-of-field and parallax drift.", "advanced", 18, ["After Effects / Blender / Motion"], ["3D camera & Z-depth", "Seamless loop motion"], ["10s seamless loop render", "Layer hierarchy breakdown", "Alpha/MP4 exports"]),
      makeProject("VID", 10, "Brand Launch Showreel Capstone", "Produce a flagship 45-60s agency launch video combining live footage, UI motion, and sound.", "advanced", 20, ["Full Post-Production"], ["Narrative arc", "Broadcast-ready polish"], ["Final master render", "9:16 social cutdown", "Post-production breakdown PDF"]),
    ],
  },
  {
    slug: "ai-and-business-automation",
    name: "AI and Business Automation",
    tagline: "Workflow orchestration, CRM pipelines, webhook automation, and AI ops",
    description:
      "Design reliable business automations linking web forms, databases, email providers, CRMs, PDF generators, and AI summarization agents.",
    icon_name: "Workflow",
    accent_color: "#34A853",
    difficulty: "intermediate",
    duration_days: 35,
    required_projects_count: 5,
    credential_type: "project_training",
    skills_covered: ["Webhooks", "APIs", "n8n / Node.js", "LLM Integration", "CRM Pipelines", "Email Automation"],
    eligibility_text: "Basic API/JSON understanding and scripting familiarity.",
    projects: [
      makeProject("ABA", 1, "Lead Capture to CRM & Slack/Email Router", "Validate incoming enquiry forms, assign reference IDs, log to DB, and route alerts.", "beginner", 10, ["TypeScript / n8n", "Webhooks", "Resend"], ["Idempotent lead ingestion", "Instant customer confirmation"], ["Webhook receiver & Zod validation", "Unique ref ID generator", "Confirmation email dispatch"]),
      makeProject("ABA", 2, "Automated PDF Proposal & Invoice Pipeline", "Generate custom PDF proposals from structured form data and store them in private buckets.", "beginner", 12, ["Node.js", "pdf-lib", "Supabase Storage"], ["Programmatic PDF rendering", "Secure link sharing"], ["Dynamic PDF template", "Private bucket upload", "Audit log entry"]),
      makeProject("ABA", 3, "AI Email Triage & Draft Assistant", "Classify inbound customer emails by intent and draft CRM-contextual replies for review.", "intermediate", 14, ["Python/TypeScript", "LLM API"], ["Human-in-the-loop approval", "Intent routing"], ["Email parser & classifier", "Draft generator", "Approval queue UI"]),
      makeProject("ABA", 4, "Support Ticket SLA & Escalation Automator", "Monitor open support tickets and trigger priority escalations before SLA breaches.", "intermediate", 14, ["Node.js", "PostgreSQL", "Cron"], ["SLA timer math", "Notification deduplication"], ["Scheduled SLA scanner", "Escalation notifications", "Ticket status history"]),
      makeProject("ABA", 5, "Automated Weekly Executive KPI Digest", "Query database metrics every Monday and send a formatted HTML summary email.", "intermediate", 12, ["TypeScript", "SQL", "Resend"], ["Scheduled reporting", "Clean HTML email layout"], ["SQL aggregation script", "HTML digest template", "Skip-if-empty guard"]),
      makeProject("ABA", 6, "Document Onboarding & Verification Bot", "Check submitted onboarding links/files for completeness and notify missing items.", "intermediate", 14, ["TypeScript", "Zod", "Storage APIs"], ["Completeness rules engine", "Clear user feedback"], ["Checklist validator", "Automated reminder email", "Status log"]),
      makeProject("ABA", 7, "Social Content Repurposing Pipeline", "Turn one long blog post into formatted LinkedIn drafts, newsletter blurbs, and tweets.", "intermediate", 12, ["Python/TypeScript", "LLM API"], ["Multi-format style constraints", "Source fidelity checks"], ["URL/Markdown ingest", "3 channel outputs", "Editorial review export"]),
      makeProject("ABA", 8, "Retry-Safe Webhook Queue & Dead-Letter Hub", "Build a reliable webhook processor handling transient 5xx failures with backoff.", "advanced", 16, ["TypeScript", "PostgreSQL"], ["Exponential backoff", "Idempotency keys"], ["Queue table & worker", "Retry & DLQ state transitions", "Re-drive endpoint"]),
      makeProject("ABA", 9, "Client Meeting Scheduler & Follow-Up Sync", "Sync consultation bookings with automated pre-call briefs and post-call action emails.", "advanced", 16, ["Next.js", "Webhooks", "Resend"], ["Timezone-safe scheduling", "Automated reminders"], ["Booking webhook handler", "Pre-call brief generator", "Follow-up template"]),
      makeProject("ABA", 10, "Automated Certificate Eligibility & Issue Pipeline", "Evaluate multi-rule completion criteria on the server and trigger PDF + QR issuance.", "advanced", 18, ["TypeScript", "PostgreSQL", "pdf-lib", "qrcode"], ["Server-authoritative eligibility", "Idempotent issuance"], ["Eligibility rule engine", "QR & PDF generator", "Public verification check"]),
      makeProject("ABA", 11, "E-commerce Abandoned Cart & Order Ops Flow", "Automate inventory checks, order confirmations, and delayed recovery reminders.", "advanced", 16, ["Node.js", "PostgreSQL", "Webhooks"], ["Cancellation on purchase", "Transactional consistency"], ["Cart state listener", "Delayed reminder logic", "Conversion tracking"]),
      makeProject("ABA", 12, "End-to-End Agency Operations Automation Suite", "Connect enquiry intake, client onboarding, task creation, and reporting in one workflow.", "advanced", 22, ["Next.js", "Supabase", "Resend", "AI"], ["Cross-module orchestration", "Auditability & error handling"], ["Integrated intake-to-project flow", "Automated status alerts", "Architecture & ops runbook"]),
      makeProject("ABA", 13, "Google Sheets Reporting & Sync Workflow", "Sync synthetic CRM/order data into structured Google Sheets dashboards with validation.", "beginner", 10, ["n8n / Node.js", "Google Sheets API"], ["Idempotent row upserts", "Synthetic data testing"], ["Sheet schema mapper", "Duplicate-row guard", "Summary tab formulas"]),
      makeProject("ABA", 14, "Human-in-the-Loop Approval Workflow", "Pause automated outbound actions until an authorized reviewer approves via signed token link.", "intermediate", 14, ["TypeScript", "PostgreSQL", "HMAC"], ["Approval state machines", "Safe action gating"], ["Pending approval queue", "Signed approve/reject links", "Audit log entry"]),
      makeProject("ABA", 15, "AI Knowledge Base Sync & Drift Notifier", "Detect updated policy/docs files, re-index embeddings, and notify ops of stale answers.", "advanced", 18, ["Python/TypeScript", "pgvector", "Cron"], ["Content hash diffing", "Incremental re-indexing"], ["Hash-based change detector", "Incremental chunk updater", "Ops summary notification"]),
    ],
  },
];
