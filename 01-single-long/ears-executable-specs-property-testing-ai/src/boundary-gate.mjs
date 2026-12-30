const TIER_3_BLOCKED_PATH_PATTERNS = [
  /(^|\/)\.env(\.|$)/i,
  /(^|\/)auth\//i,
  /(^|\/)payments\/ledger\//i,
  /(^|\/)\.github\/workflows\//i,
  /secrets?\.(json|ya?ml|pem|key)$/i,
];

const TIER_2_REVIEW_PATH_PATTERNS = [
  /(^|\/)package(-lock)?\.json$/i,
  /(^|\/)specs\/.*\.ears\.md$/i,
  /(^|\/)migrations?\//i,
];

/**
 * Deterministic Three-Tier Bounded Autonomy evaluator for coding-agent PRs.
 * Enforces AGENTS.md rules in CI rather than relying on prompt compliance.
 */
export function evaluateAgentAction({
  files = [],
  diffText = '',
  testsPassed = true,
  maxAutonomousFiles = 2,
}) {
  const normalizedFiles = files.map((f) => String(f).replace(/\\/g, '/').trim()).filter(Boolean);

  // Tier 3: Hard-blocked sensitive paths or test-weakening diffs
  for (const file of normalizedFiles) {
    if (TIER_3_BLOCKED_PATH_PATTERNS.some((rx) => rx.test(file))) {
      return {
        tier: 'TIER_3_NEVER_DO',
        decision: 'BLOCK',
        reason: `Blocked sensitive path "${file}" under Tier 3 policy (CODEOWNERS / CI lock).`,
      };
    }
  }

  if (/\b(?:test|it|describe)\.skip\s*\(/i.test(diffText) || /--no-verify/.test(diffText)) {
    return {
      tier: 'TIER_3_NEVER_DO',
      decision: 'BLOCK',
      reason: 'Blocked diff attempting to skip tests or bypass pre-commit verification.',
    };
  }

  if (!testsPassed) {
    return {
      tier: 'TIER_3_NEVER_DO',
      decision: 'BLOCK',
      reason: 'Verification gate failed: EARS property tests must pass before merge.',
    };
  }

  // Tier 2: Ask First for dependency/spec/schema edits or oversized diffs
  for (const file of normalizedFiles) {
    if (TIER_2_REVIEW_PATH_PATTERNS.some((rx) => rx.test(file))) {
      return {
        tier: 'TIER_2_ASK_FIRST',
        decision: 'REQUIRE_HUMAN_REVIEW',
        reason: `File "${file}" modifies dependencies, EARS spec, or migrations (Tier 2 review required).`,
      };
    }
  }

  if (normalizedFiles.length > maxAutonomousFiles) {
    return {
      tier: 'TIER_2_ASK_FIRST',
      decision: 'REQUIRE_HUMAN_REVIEW',
      reason: `Change touches ${normalizedFiles.length} files (autonomous micro-PR limit is ${maxAutonomousFiles}).`,
    };
  }

  // Tier 1: Always Do — small, scoped, test-verified micro-PR
  return {
    tier: 'TIER_1_ALWAYS_DO',
    decision: 'ALLOW',
    reason: `Scoped change (${normalizedFiles.length} file${normalizedFiles.length === 1 ? '' : 's'}) with all EARS properties passing.`,
  };
}
