# Stop "Convincing Wrongness": EARS Executable Specs + Property Testing for AI Agents

Companion repository for **Code with Glen** (`@CodewithGlen`).

Demonstrates how to turn vague natural-language prompts into unambiguous **EARS** (Easy Approach to Requirements Syntax) specifications, compile them into executable **property-based tests** using Node.js 22 (`node:test`) and `fast-check`, and enforce **Three-Tier Bounded Autonomy** (`AGENTS.md` + CI policy gate).

## Structure
- `specs/checkout.ears.md` — 5 canonical EARS requirements + Clarification Gate
- `AGENTS.md` — Tier 1 (Always Do) / Tier 2 (Ask First) / Tier 3 (Never Do) agent rules
- `src/checkout-naive.mjs` — AI-generated checkout handler that passes 3 happy-path unit tests while breaking money invariants
- `src/checkout-guarded.mjs` — Zod-validated, EARS-compliant checkout handler enforcing the 80% combined discount cap and positive integer quantities
- `src/boundary-gate.mjs` — Deterministic Three-Tier agent PR policy gate
- `test/example-unit.test.mjs` — 3 happy-path example unit tests (pass on naive!)
- `test/ears-properties.test.mjs` — `fast-check` property suite (1,000 runs per property, deterministic seed `20261230`)
- `test/boundary-gate.test.mjs` — Boundary gate tests
- `demo-ui/` — Lightweight local 2-pane interactive Spec & Boundary Gate runner

## Quick Start (Node.js 22 LTS)
```bash
npm install
sh run.sh
```

Or run the local interactive Spec & Boundary Gate Inspector:
```bash
npm run ui
# Open http://127.0.0.1:4175
```
