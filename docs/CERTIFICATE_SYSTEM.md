# Triwiilow — Certificate Automation System Architecture

## 1. Authoritative Eligibility Gate
- Every certificate issuance (automatic or manual) calls Phase 4's `evaluateProgramCompletionEligibility(enrollmentId)` and verifies an active `program_completions` record exists without `completion_revoked`.
- Frontend-supplied eligibility or candidate fields are never trusted.

## 2. Identifiers & References
- **Certificate Reference (`certificate_reference`)**: Collision-safe `TRW-CERT-YYYY-XXXXXX` generated atomically via `next_certificate_reference(p_year)`.
- **Verification Identifier (`verification_id`)**: Separate unpredictable token used in `/verify/[verificationId]` and QR codes.

## 3. Private Storage & Versioning
- PDFs are rendered server-side via `pdf-lib` (A4 landscape, white background, Triwiilow SVG logo, 4 brand colors, embedded PNG QR code) and stored in the private `certificates` Supabase Storage bucket at `certificates/[enrollmentId]/[certificateId]/v[version].pdf`.
- Certificates transition to `issued` or `reissued` **only after** successful storage upload and SHA-256 checksum recording.
- Corrections create a new certificate version and mark the prior version `superseded` (`superseded_by_certificate_id`).

## 4. Download Tracking & Email Delivery
- Intern downloads (`GET /api/intern/certificates/[id]/download`) increment `intern_download_count` and update `first_intern_download_at` / `last_intern_download_at`.
- Admin downloads/previews record `actor_type = 'admin'` and never inflate intern download counts.
- Issuance emails (`Congratulations! Your Triwiilow Certificate Is Ready`) use Gmail SMTP with idempotency keys; email failures do not invalidate an issued certificate.
