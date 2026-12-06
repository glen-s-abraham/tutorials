# SprintDesk Project Constitution

## 1. Zero-Dependency Core Runtime
- Backend MUST run on Node.js 22 LTS using standard library modules only.
- Frontend MUST use clean semantic HTML, CSS, and vanilla ES modules.

## 2. Strict Input Validation & Security
- Every task title MUST be trimmed and 1 to 120 characters long.
- Column statuses MUST belong to: `todo`, `in-progress`, or `done`.
- Render user input via `textContent` only; never inject raw HTML.

## 3. Persistence & Data Integrity
- Task changes MUST persist across full browser reloads without loss.
- Invalid payloads MUST return HTTP 400 with a clear error message.

## 4. Verification Before Merge
- Every acceptance criterion MUST have an automated `node:test` case.
- No feature ships until `/speckit-analyze` reports zero conflicts.
