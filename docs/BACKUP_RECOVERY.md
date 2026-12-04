# Triwiilow — Database Backup, Recovery & Rollback Strategy

## 1. Supabase Database & Storage Backups
- **Availability**: Automated daily backups and Point-in-Time Recovery (PITR) depend on the active Supabase project tier (verify under Supabase Dashboard → Database → Backups).
- **Pre-Migration Rule**: Before applying any new migration in production, take an encrypted `pg_dump` snapshot stored securely offline (never commit to GitHub or store in public buckets).
- **Storage Assets**: Keep private buckets (`submissions`, `certificates`, `offer-letters`, `company-assets`) versioned; never auto-delete issued certificates.

## 2. Deployment Rollback Procedure
1. **Vercel Rollback**: In Vercel Dashboard → Deployments, promote the last known-good deployment to Production.
2. **Git Revert**: Revert the offending commit (`git revert <sha>`) and push to `main`.
3. **Database Compatibility**: Application rollbacks do not automatically reverse SQL migrations (`0001`–`0013`). All Triwiilow migrations are non-destructive and backward-compatible; use feature flags or maintenance toggles in `/admin/system-health` if an integration must be paused immediately.
