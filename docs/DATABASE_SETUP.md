# Triwiilow — Database Setup

1. Apply migrations `supabase/migrations/0001_initial_schema.sql` through `0012_phase6_recruitment_sheets_payments.sql` sequentially.
2. Seed roles, domains, and projects:
   - `npm run db:seed`
   - `npm run db:seed:projects`
   - `npx tsx --env-file=.env.local supabase/seed/seed-phase4-assessments.ts`
3. All migrations and seed scripts are non-destructive and idempotent. Never reset the production database.
