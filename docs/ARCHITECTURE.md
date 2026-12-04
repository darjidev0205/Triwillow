# Triwiilow — System Architecture

- **Frontend**: Next.js 15 App Router + React 19 + Tailwind CSS 4. Public website uses dark cinematic `#0B0E14` / `#14151C` surfaces with `#EA4335`, `#4285F4`, `#34A853`, `#FBBC05` accents.
- **Auth & RBAC**: Supabase Auth + `profiles`, `roles`, `permissions`, `user_roles`, `role_permissions`, `authorized_interns`, `account_invitations`.
- **Services**: Server-only TypeScript modules (`import "server-only"`) enforcing business rules before database writes.
- **Database**: PostgreSQL 15+ on Supabase (`0001`–`0012` migrations) with RLS enabled across user, submission, assessment, certificate, and recruitment tables.
- **Private Storage**: `submissions`, `certificates`, `offer-letters`, `company-assets` buckets (`public = false`) accessed via server-authorized routes or short-lived signed URLs.
