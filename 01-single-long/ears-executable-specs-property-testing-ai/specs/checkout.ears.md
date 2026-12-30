# Checkout Pricing Specification (EARS Syntax)

Every requirement below follows Alistair Mavin's Easy Approach to Requirements Syntax (EARS)
and maps directly to an executable property test in `test/ears-properties.test.mjs`.

## Clarification Gate
- Zero `[NEEDS CLARIFICATION]` markers allowed before implementation.
- Domain touches money (`totalCents` billing calculation) -> mandatory human sign-off on discount cap (`80%`).

## Requirements

1. **Ubiquitous (EARS-01 — Price Floor & Ceiling)**
   THE checkout service SHALL always return an integer `totalCents` such that `0 <= totalCents <= unitPriceCents * qty`.

2. **Event-Driven (EARS-02 — Stacked Discount Cap)**
   WHEN a customer applies both `promoPct` and `loyaltyPct` discounts,
   THE checkout service SHALL cap the combined discount at `80%` of the order subtotal (`totalCents >= Math.round(subtotal * 0.20)`).

3. **State-Driven (EARS-03 — Member Tier Discount)**
   WHILE the customer account is in `VIP` tier,
   THE checkout service SHALL apply the loyalty discount only up to the remaining allowance under the `80%` cap.

4. **Optional Feature (EARS-04 — Currency Tax Rounding)**
   WHERE regional tax rounding is enabled,
   THE checkout service SHALL round intermediate discount amounts to exact integer cents using half-up integer rounding.

5. **Unwanted Behavior (EARS-05 — Invalid Quantities & Negatives)**
   IF `qty <= 0`, `unitPriceCents < 0`, `promoPct < 0`, `promoPct > 100`, or any numeric field is non-integer / non-finite,
   THEN THE checkout service SHALL reject the request with `CheckoutInvariantError` and emit zero charge amount.
