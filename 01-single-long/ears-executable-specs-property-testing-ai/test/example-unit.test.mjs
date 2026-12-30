import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCheckout } from '../src/checkout-naive.mjs';

test('standard order with no discount', () => {
  const res = calculateCheckout({ unitPriceCents: 2500, qty: 2 });
  assert.equal(res.totalCents, 5000);
});

test('single 20% promo code on valid order', () => {
  const res = calculateCheckout({ unitPriceCents: 5000, qty: 1, promoPct: 20 });
  assert.equal(res.totalCents, 4000);
});

test('VIP customer combining 25% promo and 15% loyalty', () => {
  const res = calculateCheckout({
    unitPriceCents: 4000,
    qty: 2,
    promoPct: 25,
    loyaltyPct: 15,
  });
  assert.equal(res.totalCents, 4800);
});
