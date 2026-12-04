# Triwiilow — Phase 2 Development Checklist

Status Legend: `Not Started` | `In Progress` | `Implemented` | `Tested` | `Blocked`

## 1. Phase 1 Verification & Blockers
- [x] Supabase connectivity & keys verified (`Tested`)
- [x] `guard_last_super_admin()` trigger fix in `0002_rls_and_functions.sql` (`Tested`)
- [x] `0003`–`0005` migrations applied cleanly (`Tested`)
- [x] Super Admin bootstrap & login verified (`Tested`)
- [x] Hydration warning fix in `src/app/layout.tsx` (`Implemented`)

## 2. Phase 2 Database Architecture
- [x] `0006_phase2_projects_workspace.sql` migration (`Tested`)
- [x] Normalized `project_milestones`, `project_requirements`, `project_resources`, `project_deliverables`, `project_rubrics` (`Tested`)
- [x] `enrollment_requirements`, `intern_milestone_progress`, `intern_project_notes`, `learning_resources` (`Tested`)
- [x] Domain-based & ownership Row Level Security policies + `guard_enrollment_project_status()` (`Implemented`)

## 3. 217-Project Curriculum & Seed System
- [x] 17 domains configured with exact project counts & required counts (217 total) (`Tested`)
- [x] `npm run db:seed:projects` idempotent script with `--dry-run` (`Tested`)
- [x] Domain-specific `learning_resources` seeded with verified HTTPS URLs (`Implemented`)

## 4. Intern Portal — Navigation, Dashboard & Workspace
- [x] Desktop sidebar & mobile bottom nav (`Implemented`)
- [x] Enhanced `/intern/dashboard` with real stats & activity (`Implemented`)
- [x] `/intern/projects` domain-restricted Project Library (`Implemented`)
- [x] `/intern/projects/[projectId]` Detail + Start/Continue + Personal Workspace (`Implemented`)
- [x] `/intern/my-projects` (`Implemented`)
- [x] `/intern/resources` (`Implemented`)
- [x] `/intern/progress` (Personal vs Verified separation) (`Implemented`)
- [x] `/intern/certificates` (Locked Certificate Eligibility Architecture) (`Implemented`)

## 5. Admin Portal — Project & Domain Management
- [x] `/admin/projects`, `/admin/projects/new`, `/admin/projects/[id]`, `/admin/projects/[id]/edit`, `/admin/domains/[id]/projects` (`Implemented`)
- [x] Multi-section Project Builder with dynamic fields, draft, preview, duplicate, archive (`Implemented`)
- [x] Domain Configuration Panel (`Implemented`)
- [x] Learning Resources management API (`/api/admin/resources`) (`Implemented`)
- [x] Extended `/admin/interns/[id]` project activity tracking (`Implemented`)

## 6. Verification & Testing
- [x] Unit tests (`tests/unit/phase2-curriculum.test.ts` + `platform-logic.test.ts`: 19/19 passed) (`Tested`)
- [x] `npm run typecheck`, `npm run lint`, `npm run build` (`Tested`)
