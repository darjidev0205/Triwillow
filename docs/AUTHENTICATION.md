# Triwiilow — Authentication & Authorization

- **Super Admin / Staff**: Authenticated via `/admin/login` with `profiles.account_type = 'admin'` and RBAC permissions (`requirePermission`, `assertApiPermission`).
- **Approved-Email Interns**: Interns cannot self-register on the public website. An administrator authorizes them in `authorized_interns`, issuing a hashed single-use `account_invitations` token (`/intern/activate?token=...`) and permanent `TRW-YYYY-XXXXXX` Intern ID.
- **Password Recovery**: `/intern/forgot-password` and `/intern/reset-password` issue hashed single-use recovery tokens via Gmail SMTP.
