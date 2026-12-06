# Requirements Quality Checklist (001-sprintdesk-kanban)

> Reviewer-owned "unit tests for your requirements" — validates clarity
> and completeness BEFORE writing implementation code.

- [x] CHK01 Spec stays strictly on WHAT and WHY (zero framework/library names in `spec.md`)
- [x] CHK02 Every user story (US1–US3) defines testable Given/When/Then acceptance criteria
- [x] CHK03 Edge cases resolved via `/speckit-clarify` (blank titles, >120 chars, default priority)
- [x] CHK04 Security rule from `constitution.md` mapped in `plan.md` (safe `textContent` rendering)
- [x] CHK05 Persistence requirement covered both server-side (`data/tasks.json`) and on page reload
- [x] CHK06 Automated test verification (`node:test`) scheduled in `tasks.md` before final merge
