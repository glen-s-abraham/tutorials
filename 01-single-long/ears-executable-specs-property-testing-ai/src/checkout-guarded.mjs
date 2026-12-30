import { z } from 'zod';

export const MAX_COMBINED_DISCOUNT_PCT = 80;

export class CheckoutInvariantError extends Error {
  constructor(message, issues = []) {
    super(message);
    this.name = 'CheckoutInvariantError';
    this.issues = issues;
  }
}

export const CheckoutRequestSchema = z.object({
  unitPriceCents: z.number().int().min(0).max(10_000_000),
  qty: z.number().int().min(1).max(1_000),
  promoPct: z.number().int().min(0).max(100).default(0),
  loyaltyPct: z.number().int().min(0).max(100).default(0),
});

/**
 * EARS-compliant checkout pricing handler.
 * Enforces contract schema (EARS-05), combined discount cap (EARS-02),
 * and non-negative bounded integer cents (EARS-01).
 */
export function calculateCheckout(rawInput) {
  const parsed = CheckoutRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new CheckoutInvariantError(
      'Checkout request violated EARS-05 input contract',
      parsed.error.issues
    );
  }

  const { unitPriceCents, qty, promoPct, loyaltyPct } = parsed.data;
  const subtotalCents = unitPriceCents * qty;
  const appliedDiscountPct = Math.min(promoPct + loyaltyPct, MAX_COMBINED_DISCOUNT_PCT);
  const discountCents = Math.round((subtotalCents * appliedDiscountPct) / 100);
  const totalCents = Math.max(0, Math.min(subtotalCents, subtotalCents - discountCents));

  return {
    subtotalCents,
    appliedDiscountPct,
    discountCents,
    totalCents,
  };
}
