# Triwiilow / Tetravilo — Implementation Status

> **Brand Configuration:** Centralized in `src/config/brand.ts` and `NEXT_PUBLIC_BRAND_NAME` (defaulting to **Triwiilow** to match the uploaded brand system & domain `triwillo.in`, configurable globally to **Tetravilo** or any brand name without component edits).

| Phase | Module / Feature | Status | Notes |
|---|---|---|---|
| Phase 1 | Repository & Next.js 15 App Router Setup | In Progress | Scaffolding Next.js, TypeScript, Tailwind CSS v4 |
| Phase 1 | Brand Config & Design System (`brand.ts`, CSS tokens) | Not Started | Colors `#EA4335`, `#4285F4`, `#34A853`, `#FBBC05`, `#0B0D12` / `#FFFFFF` |
| Phase 1 | Environment Configuration (`.env.example`) | Implemented | All Supabase, Resend, App, Brand, Security env vars documented |
| Phase 1 | PostgreSQL Schema & Migrations | Not Started | Full normalized schema + versioning + constraints |
| Phase 1 | Row Level Security (RLS) & Database Functions | Not Started | Least-privilege RLS, RBAC helpers, eligibility calculation |
| Phase 1 | Seed Scripts (14 Services, 14 Domains, Projects, Roles) | Not Started | Realistic projects for all 14 domains |
| Phase 2 | Public Navigation & Footer | Not Started | Desktop + mobile menu, brand mark |
| Phase 2 | Homepage ("Founder in Motion" Hero + Sections) | Not Started | 3D glass UI carousel cards, Services Bento, Internships, FAQ |
| Phase 2 | Dynamic Services System & Detail Pages | Not Started | `/services`, `/services/[slug]` |
| Phase 2 | Internship Landing & Domain Detail Pages | Not Started | `/internships`, `/internships/[slug]` |
| Phase 2 | Projects Portfolio, About, Contact, Blog, Legal | Not Started | `/projects`, `/about`, `/contact`, `/blog`, legal drafts |
| Phase 2 | Client Enquiry System & Validation | Not Started | Rate-limited API, ref ID, Resend confirmation |
| Phase 2 | SEO Foundation (`sitemap.ts`, `robots.ts`, Metadata) | Not Started | Structured data, noindex on portals |
| Phase 3 | Supabase Auth (Register, Login, Reset, Verify) | Not Started | SSR cookies, middleware protection |
| Phase 3 | RBAC & Permission Engine | Not Started | 7 default roles + custom roles + backend enforcement |
| Phase 4 | Student Portal (`/dashboard/*`) | Not Started | Overview, Programs, Explore, Projects, Submissions, Progress, Certificates, Support, Profile, Settings |
| Phase 4 | Project Submission System & Private Storage | Not Started | Versioned submissions, signed URLs, file validation |
| Phase 5 | Admin & Mentor Portal (`/admin/*`) | Not Started | Full permission-gated modules |
| Phase 5 | Mentor Evaluation & Rubric Scoring | Not Started | Configurable 100-pt rubric, override guard |
| Phase 5 | Team Management, Invitations & Audit Logs | Not Started | Expiring invite tokens, immutable audit trail |
| Phase 6 | Certificate Eligibility, Issuance & PDF/QR | Not Started | `pdf-lib` generator, `qrcode`, idempotent issuance |
| Phase 6 | Public Certificate Verification (`/verify`) | Not Started | Privacy-safe, rate-limited verification |
| Phase 7 | Business Modules, CMS, Notifications, Support, Email | Not Started | Enquiries CRM, CMS, Realtime/DB notifications, Resend templates |
| Phase 8 | Unit, Integration & E2E Verification | Not Started | Typecheck, lint, Vitest, Playwright, production build |
| Phase 8 | Deployment & Operations Documentation | Not Started | Supabase, Vercel, Cloudflare, Super Admin guide |
