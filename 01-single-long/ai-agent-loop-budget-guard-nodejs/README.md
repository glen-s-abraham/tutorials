# Stop Runaway AI Agent Loops: Token Budgets & Cycle Guards (Node.js 22)

Zero-dependency Node.js 22 LTS implementation of an `AgentBudgetGuard` that prevents OWASP LLM10:2025 Unbounded Consumption in tool-calling AI agents.

## What's Inside
- `naive-agent-loop.mjs` — Unprotected `while` loop showing how a flaky tool causes unbounded token burn.
- `cycle-detector.mjs` — Canonical JSON + `node:crypto` SHA-256 tool-call fingerprinting for exact repeats (`A -> A -> A`) and ping-pong oscillation (`A -> B -> A -> B`).
- `agent-budget-guard.mjs` — `AgentBudgetGuard` enforcing `maxSteps`, `maxTotalTokens`, `maxCostUsd`, and `AbortSignal.timeout`.
- `demo.mjs` — Side-by-side simulation of naive vs. guarded runs across 5 scenarios.
- `agent-budget-guard.test.mjs` — Unit test suite using Node.js 22 built-in `node:test`.

## Run Locally (Node.js 22+)
```bash
sh run.sh
```
