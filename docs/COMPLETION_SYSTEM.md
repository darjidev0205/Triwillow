# Triwiilow — Program Completion & Assessment System

- **Rules & Snapshots**: `program_completion_rules` defines domain/program criteria; `enrollment_completion_requirements` snapshots rules per enrollment.
- **Centralized Eligibility Engine**: `evaluateProgramCompletionEligibility` checks 10 criteria (auth, activation, enrollment, distinct projects, mandatory projects, avg score, min duration, final assessment, restrictions, final approval).
- **Final Assessments**: Timed attempts (`expires_at` enforced server-side), admin-only `assessment_answer_keys`, objective auto-grading, manual review for subjective/practical items.
- **Completion Summary PDF**: White A4 `PROGRAM COMPLETION REPORT` generated via `completion-summary-pdf.ts`.
