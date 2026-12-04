# Triwiilow — Phase 5 Development Checklist

Status Legend: `Not Started` | `In Progress` | `Implemented` | `Tested` | `Blocked`

## 1. Phase 3 & 4 Audit & Fixes
- [x] `docs/PHASE_3_4_AUDIT.md` completed (`Tested`)
- [x] `certificate-service.ts` upgraded from Phase 1 RPC to Phase 4 `evaluateProgramCompletionEligibility` (`Implemented`)
- [x] Admin vs Intern download tracking separated (`Implemented`)

## 2. Database & Private Storage Architecture
- [x] `0011_phase5_certificates.sql` applied to Supabase (`Tested`)
- [x] Private `certificates` storage bucket created (`Tested`)
- [x] Collision-safe `next_certificate_reference` (`TRW-CERT-YYYY-XXXXXX`) (`Tested`)
- [x] `certificate_templates`, `certificate_template_versions`, `certificate_issuance_jobs`, `certificate_status_history`, `certificate_revocations`, `certificate_verification_events` (`Tested`)

## 3. Certificate PDF, Issuance & Verification
- [x] White A4 landscape `certificate-pdf.ts` with Triwiilow SVG logo, 4 brand colors, QR code, signature/seal support (`Tested`)
- [x] Production `localhost` URL guard in `resolveVerificationBaseUrl` (`Tested`)
- [x] Automatic & manual issuance modes (`issueCertificateIdempotent`), correction/reissuance (`superseded`), revocation (`Implemented`)
- [x] Branded Gmail SMTP issuance email (`Congratulations! Your Triwiilow Certificate Is Ready`) (`Implemented`)

## 4. Portals & APIs
- [x] `/intern/certificates` Locked / Eligible / Issued + QR + Download + Copy Verification Link (`Implemented`)
- [x] `/api/intern/certificates/[id]/download` private bucket retrieval & intern-only download counting (`Implemented`)
- [x] `/verify/[verificationId]` Valid / Revoked / Superseded / Not Found + rate limiting + event logging (`Implemented`)
- [x] `/admin/certificates` governance dashboard, directory, CSV export, reissue, revoke (`Implemented`)
- [x] `/admin/certificates/templates` template editor & Sample PDF preview (`Implemented`)
- [x] Extended `/admin/interns/[id]` with Certificate & Download Activity (`Implemented`)
