# Triwiilow

**Build. Learn. Create. Grow.**

## Project Overview

Triwiilow is a technology and creative services platform paired with a private, administrator-governed project-based learning and internship management system.

- **Public Business Website**: Showcases Triwiilow services, portfolio projects, and contact/enquiry workflows without exposing private intern registration or portal links.
- **Private Intern Portal**: Approved-email authentication, domain-wise project library (17 domains, 217+ projects), milestone workspace, deliverable submissions, final assessments, completion tracking, and verified certificates.
- **Administrator Portal**: Super Admin & RBAC governance, intern authorization, offer letter generation, rubric-based project reviews, assessment builder, completion approvals, certificate management, Google Sheets / CSV recruitment, and payment verification.

## Technology Stack

- **Framework**: Next.js 15 (`next build --turbopack`), React 19, TypeScript 5
- **Styling**: Tailwind CSS 4, Framer Motion, Lucide React, Radix UI primitives
- **Backend & Database**: Supabase (PostgreSQL, Auth, Row Level Security, Private Storage)
- **PDF & QR Generation**: `pdf-lib`, `qrcode`
- **Transactional Email**: Nodemailer (Gmail SMTP STARTTLS primary; Resend/Brevo optional)
- **Payments & Integrations**: Razorpay Orders/Payment Links/Webhooks (optional), Google Sheets API v4 (Service Account RS256 JWT), UTF-8 CSV Import
- **Testing**: Vitest (unit), `tsx` integration suite, ESLint, Playwright (E2E)

## Project Architecture

- **Frontend (`src/app`, `src/components`)**: App Router with separate route groups for public pages (`(public)`), auth (`(auth)`), private intern portal (`/intern/*`), and role-protected admin portal (`/admin/*`).
- **Backend (`src/app/api`, `src/services`)**: Server-only domain services (`authorized-intern-service.ts`, `phase2-intern-workspace.ts`, `phase3-submission-service.ts`, `phase4-completion-service.ts`, `phase4-assessment-service.ts`, `certificate-service.ts`, `phase6-sheets-csv-service.ts`, `phase6-recruitment-service.ts`).
- **Database (`supabase/migrations/0001`–`0012`)**: UUID primary keys, foreign-key integrity, atomic ID generators (`TRW-YYYY-XXXXXX`, `TRW-CERT-YYYY-XXXXXX`), triggers, and Row Level Security.
- **Storage**: Private Supabase buckets for `submissions`, `certificates`, `offer-letters`, and `company-assets`.

## Development Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/darjidev0205/Triwillow.git
   cd Triwillow
   ```
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your Supabase, Gmail SMTP, and optional Google Sheets / Razorpay credentials. Never commit `.env.local`.
4. **Configure Supabase & Apply Migrations**:
   Apply migrations `supabase/migrations/0001_initial_schema.sql` through `0012_phase6_recruitment_sheets_payments.sql` in order against your Supabase PostgreSQL database.
5. **Run Idempotent Seed Scripts**:
   ```bash
   npm run db:seed
   npm run db:seed:projects
   npx tsx --env-file=.env.local supabase/seed/seed-phase4-assessments.ts
   ```
6. **Initialize Super Admin**:
   Set temporary bootstrap env vars and run `npm run admin:bootstrap`.
7. **Start Development Server**:
   ```bash
   npm run dev
   ```

## Available Routes

- **Public**: `/`, `/services`, `/services/[slug]`, `/projects`, `/projects/[slug]`, `/about`, `/contact`, `/verify`, `/verify/[verificationId]`
- **Intern Portal**: `/intern/login`, `/intern/activate`, `/intern/forgot-password`, `/intern/reset-password`, `/intern/dashboard`, `/intern/projects`, `/intern/my-projects`, `/intern/projects/[projectId]`, `/intern/projects/[projectId]/submit`, `/intern/submissions`, `/intern/assessment`, `/intern/completion`, `/intern/progress`, `/intern/certificates`, `/intern/offer-letter`
- **Admin Portal**: `/admin/login`, `/admin/dashboard`, `/admin/interns`, `/admin/interns/new`, `/admin/interns/[id]`, `/admin/domains`, `/admin/projects`, `/admin/reviews`, `/admin/completions`, `/admin/completion-settings`, `/admin/assessments`, `/admin/certificates`, `/admin/certificates/templates`, `/admin/recruitment`, `/admin/recruitment/campaigns`, `/admin/recruitment/applications`, `/admin/recruitment/imports`, `/admin/payments`, `/admin/settings/integrations`, `/admin/email-logs`, `/admin/audit-logs`

## Development Phases (1–6)

- **Phase 1**: Super Admin RBAC, approved-email intern authorization, activation tokens, password recovery, Intern IDs, Offer Letter PDFs, Gmail SMTP — *Implemented & Verified*
- **Phase 2**: 17-domain project library (217+ projects), intern project selection, workspace, learning resources, milestones — *Implemented & Verified*
- **Phase 3**: Domain-specific project submissions, private file uploads, 100-point rubric reviews, revisions, verified progress — *Implemented & Verified*
- **Phase 4**: Configurable completion rules & snapshots, 10-point eligibility engine, final assessments, auto/manual completion, A4 Completion Summary PDF — *Implemented & Verified*
- **Phase 5**: Certificate PDFs, `TRW-CERT-YYYY-XXXXXX` references, QR codes, private storage, download tracking, `/verify`, revocation & reissuance — *Implemented & Verified*
- **Phase 6**: Recruitment campaigns, Google Sheets API v4 sync, UTF-8 CSV import, Razorpay Payment Links/Webhooks, manual UPI verification, provisioning, notification queue — *Implemented (external live Sheets key & public webhook pending production config)*

## Testing

```bash
npm run typecheck
npm run lint
npm test
npm run test:integration
npm run build
```

## Deployment & Security

- Approved-email authorization and Supabase RLS enforce strict tenant isolation (`interns` cannot access `assessment_answer_keys`, private buckets, or admin routes).
- Server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GMAIL_SMTP_PASSWORD`, `RAZORPAY_KEY_SECRET`, `GOOGLE_PRIVATE_KEY`) are never exposed via `NEXT_PUBLIC_`.
- See [docs/DEPLOYMENT_CHECKLIST.md](docs/DEPLOYMENT_CHECKLIST.md) and [docs/PRODUCTION_CONFIGURATION.md](docs/PRODUCTION_CONFIGURATION.md) before Vercel deployment.
