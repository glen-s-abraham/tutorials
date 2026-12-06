# SprintDesk — GitHub Spec Kit Complete Guide (End-to-End SDD App)

Companion repository for **Code with Glen** (`@CodewithGlen`):
*GitHub Spec Kit Complete Guide: Build a Real Web App with SDD*

## Spec Kit Artifacts Included (Generated via `specify init --integration agy`)

- `.specify/memory/constitution.md` — Non-negotiable engineering, security (`textContent`-only rendering), and testing rules
- `.specify/feature.json` — Active feature pointer (`specs/001-sprintdesk-kanban`)
- `specs/001-sprintdesk-kanban/spec.md` — Business requirements & clarifications (strictly WHAT & WHY, zero tech stack)
- `specs/001-sprintdesk-kanban/plan.md` — Technical architecture, data model, and REST contracts
- `specs/001-sprintdesk-kanban/checklists/requirements.md` — Requirements-quality gate checklist
- `specs/001-sprintdesk-kanban/tasks.md` — Dependency-ordered implementation tasks
- `.agents/skills/speckit-*` — Official Antigravity (`agy`) Spec Kit skills

## Run & Verify Locally (Node.js 22 LTS)

```bash
# Run cross-artifact audit + automated node:test suite
chmod +x run.sh && ./run.sh

# Launch the live SprintDesk Kanban web app
node server.mjs
# Open http://127.0.0.1:4173
```
