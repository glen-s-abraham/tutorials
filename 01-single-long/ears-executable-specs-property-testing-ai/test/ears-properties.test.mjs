import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';

const target = process.env.TARGET === 'naive' ? 'naive' : 'guarded';
const mod =
  target === 'naive'
    ? await import('../src/checkout-naive.mjs')
    : await import('../src/checkout-guarded.mjs');

const { calculateCheckout } = mod;
const SEED = 20261230;
const NUM_RUNS = 1000;

test(`[${target}] EARS-01 & EARS-02: totalCents stays bounded and combined discount never exceeds 80%`, async () => {
  await fc.assert(
    fc.property(
      fc.integer({ min: 100, max: 500_000 }),
      fc.integer({ min: 1, max: 50 }),
      fc.integer({ min: 0, max: 100 }),
      fc.integer({ min: 0, max: 100 }),
      (unitPriceCents, qty, promoPct, loyaltyPct) => {
        const res = calculateCheckout({ unitPriceCents, qty, promoPct, loyaltyPct });
        const subtotal = unitPriceCents * qty;
        const minAllowedTotal = subtotal - Math.round((subtotal * 80) / 100);

        assert.equal(Number.isInteger(res.totalCents), true);
        assert.ok(
          res.totalCents >= 0,
          `Negative total ${res.totalCents}c for subtotal=${subtotal}c (promo=${promoPct}%, loyalty=${loyaltyPct}%)`
        );
        assert.ok(
          res.totalCents <= subtotal,
          `Total ${res.totalCents}c exceeded subtotal ${subtotal}c`
        );
        assert.ok(
          res.totalCents >= minAllowedTotal,
          `Discount exceeded 80% cap: got ${res.totalCents}c, min allowed ${minAllowedTotal}c`
        );
      }
    ),
    { numRuns: NUM_RUNS, seed: SEED }
  );
});

test(`[${target}] EARS-05: invalid qty <= 0 or negative price must reject instead of returning negative total`, async () => {
  await fc.assert(
    fc.property(
      fc.integer({ min: 100, max: 50_000 }),
      fc.integer({ min: -50, max: 0 }),
      (unitPriceCents, badQty) => {
        assert.throws(
          () => calculateCheckout({ unitPriceCents, qty: badQty, promoPct: 10 }),
          /CheckoutInvariantError|invalid|contract/i,
          `Expected rejection for qty=${badQty}`
        );
      }
    ),
    { numRuns: NUM_RUNS, seed: SEED }
  );
});

test(`[${target}] EARS-01 idempotency: identical checkout inputs always produce identical output`, async () => {
  await fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 200_000 }),
      fc.integer({ min: 1, max: 25 }),
      fc.integer({ min: 0, max: 100 }),
      fc.integer({ min: 0, max: 100 }),
      (unitPriceCents, qty, promoPct, loyaltyPct) => {
        const input = { unitPriceCents, qty, promoPct, loyaltyPct };
        const first = calculateCheckout(input);
        const second = calculateCheckout(input);
        assert.deepEqual(first, second);
      }
    ),
    { numRuns: NUM_RUNS, seed: SEED }
  );
});
