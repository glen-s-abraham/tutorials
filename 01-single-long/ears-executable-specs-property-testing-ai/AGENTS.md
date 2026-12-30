# AGENTS.md — Three-Tier Bounded Autonomy Policy

Treat coding agents like fast, junior teammates: automate small verified changes,
pause on architecture/money/auth changes, and hard-block destructive or secret-touching actions in CI.

## Tier 1: Always Do (Autonomous Micro-PRs)
- Edit 1-2 files under `src/` or `test/` with clear EARS requirements.
- Add `fast-check` properties matching `specs/*.ears.md`.
- Run `node --test` locally before reporting completion.

## Tier 2: Ask First (Human Review Gate)
- Modify `package.json`, lockfiles, or external dependencies.
- Change public API schemas, discount caps, or touch > 3 files in a single PR.
- Add a new abstraction layer (Simplicity & Anti-Abstraction Gate).

## Tier 3: Never Do (CI & CODEOWNERS Hard Block)
- Read, print, or commit `.env`, API keys, or credentials.
- Edit `auth/`, `payments/ledger/`, or `.github/workflows/` without explicit human token.
- Disable, skip (`test.skip`), or weaken existing property tests to make CI green.
