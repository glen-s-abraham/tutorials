# Java 21 Basics — Episode 3: Methods, Parameters, Overloading, and Variable Scope

Companion code for **Code with Glen (`@CodewithGlen`)** — *Java 21 Basics for Developers, Episode 3*.

## What This Demo Proves

Using a real SaaS **Invoice & Payment Billing Helper Service** (`InvoiceBillingService.java`), this verified Java 21 LTS example demonstrates:

1. **Reusable Helper Methods & Validation** — Explicit return types (`long`, `String`) and fail-fast input guards (`IllegalArgumentException`) instead of copy-pasted billing logic.
2. **Java Pass-by-Value Semantics** — Proves primitives copy values (`10000` stays `10000`), mutating a `List` via a copied reference updates the heap object, and reassigning a parameter reference inside a method never clears the caller's reference.
3. **Method Overloading** — Clean telescoping delegation (`2-arg` → `3-arg` → `4-arg`) keeping validation in one single source of truth.
4. **Field Shadowing Bug vs. Clean Block Scope** — Reproduces a silent parameter-shadowing bug (`defaultTaxRatePercent = defaultTaxRatePercent`) and fixes it with explicit `this.` and tight `if`-block scope.

## Run Locally (Java 21 LTS)

```bash
chmod +x run.sh
./run.sh
```

Or inside Docker:

```bash
docker run --rm -v "$PWD":/work -w /work eclipse-temurin:21-jdk sh ./run.sh
```
