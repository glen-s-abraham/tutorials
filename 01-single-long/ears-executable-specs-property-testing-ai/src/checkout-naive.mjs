/**
 * Naive AI-generated checkout pricing handler.
 * Compiles cleanly and passes happy-path example unit tests,
 * yet silently breaks money invariants on negative quantities
 * and stacked promo + loyalty discounts exceeding 100%.
 */
export function calculateCheckout({
  unitPriceCents,
  qty,
  promoPct = 0,
  loyaltyPct = 0,
}) {
  const subtotalCents = unitPriceCents * qty;
  const combinedPct = promoPct + loyaltyPct;
  const discountCents = Math.round(subtotalCents * (combinedPct / 100));
  const totalCents = subtotalCents - discountCents;

  return {
    subtotalCents,
    appliedDiscountPct: combinedPct,
    discountCents,
    totalCents,
  };
}
