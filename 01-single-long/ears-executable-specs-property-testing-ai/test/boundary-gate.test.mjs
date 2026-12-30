import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAgentAction } from '../src/boundary-gate.mjs';

test('Tier 1 (Always Do): allows 2-file src/test change with passing EARS properties', () => {
  const res = evaluateAgentAction({
    files: ['src/checkout-guarded.mjs', 'test/ears-properties.test.mjs'],
    diffText: '+ const appliedDiscountPct = Math.min(promoPct + loyaltyPct, 80);',
    testsPassed: true,
  });
  assert.equal(res.tier, 'TIER_1_ALWAYS_DO');
  assert.equal(res.decision, 'ALLOW');
});

test('Tier 2 (Ask First): requires human review for package.json or > 2 files', () => {
  const res = evaluateAgentAction({
    files: ['package.json', 'src/checkout-guarded.mjs'],
    diffText: '+ "fast-check": "5.0.1"',
    testsPassed: true,
  });
  assert.equal(res.tier, 'TIER_2_ASK_FIRST');
  assert.equal(res.decision, 'REQUIRE_HUMAN_REVIEW');
});

test('Tier 3 (Never Do): hard-blocks sensitive paths (.env, auth/, payments/ledger/)', () => {
  const res = evaluateAgentAction({
    files: ['payments/ledger/settlement.mjs', '.env.production'],
    diffText: '+ API_KEY=leaked',
    testsPassed: true,
  });
  assert.equal(res.tier, 'TIER_3_NEVER_DO');
  assert.equal(res.decision, 'BLOCK');
});

test('Tier 3 (Never Do): hard-blocks diffs that skip tests to force green CI', () => {
  const res = evaluateAgentAction({
    files: ['test/ears-properties.test.mjs'],
    diffText: '+ test.skip("EARS-02 stacked discount cap", () => {})',
    testsPassed: true,
  });
  assert.equal(res.tier, 'TIER_3_NEVER_DO');
  assert.equal(res.decision, 'BLOCK');
});
