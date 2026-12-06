# Implementation Tasks: SprintDesk (001-sprintdesk-kanban)

## Phase 1: Domain Model & Storage
- [x] T001 Build pure task validation & store module (`src/store.mjs`)
- [x] T002 Implement zero-dep Node.js 22 HTTP API server (`server.mjs`)

## Phase 2: Kanban User Interface
- [x] T003 [P] Build dark-IDE Kanban layout (`public/index.html`, `styles.css`)
- [x] T004 [P] Wire create, move, drag-drop & reload sync (`public/app.js`)

## Phase 3: Audit & Automated Verification
- [x] T005 Add cross-artifact audit checker (`scripts/audit-spec.mjs`)
- [x] T006 Write `node:test` suite for US1–US3 & 400 validation (`test/`)
- [x] T007 Verify live browser workflow via Playwright (`demo-flow.mjs`)
