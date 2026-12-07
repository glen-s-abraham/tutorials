# O — Open/Closed Principle in Java 21 (Ep 3): Add Features Without Breaking Old Code

Companion Java 21 + JUnit 5 project for **Code with Glen (`@CodewithGlen`)** — Episode 3 of the 6-part *SOLID Principles in Java 21* series.

## What's Inside
- `DiscountBefore.java` & `DiscountAfter.java` — 10-line mini example turning an `if/else` discount calculator into pluggable `DiscountRule` classes (`RegularDiscount`, `VipDiscount`, `FestivalDiscount`).
- `PaymentMethod.java`, `CardPayment.java`, `PayPalPayment.java`, `UpiPayment.java`, `OrderProcessor.java` — Refactored payment plug interface where adding `UpiPayment` requires **zero edits** to `OrderProcessor.java`.
- `OrderOcpTest.java` — Passing JUnit 5 suite proving Card, PayPal, and brand-new UPI payments all work seamlessly.

## Run in Docker (Java 21 LTS)
```bash
docker run --rm --network none -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
