# Triwiilow — Project Submission & Evaluation System

- **Domain Presets**: `phase3-submission-service.ts` adapts required/optional deliverables per domain (Web, Cybersecurity, UI/UX, Video, AI/ML).
- **Private Uploads**: Stored in `submissions` bucket (`public = false`) with MIME, extension, size, and magic-byte validation.
- **Rubric Reviews**: 5-criterion 100-point rubric (`functionality_execution` 35, `technical_quality` 20, `design_presentation` 15, `understanding_originality` 20, `documentation` 10), passing score guard (default 70), and immutable version history.
- **Verified Progress**: Distinct approved projects / required projects capped at 100%.
