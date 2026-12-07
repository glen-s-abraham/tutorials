# D — Dependency Inversion Principle in Java 21 (Ep 6 Finale): From Spaghetti to Clean Code

Companion Java 21 + JUnit 5 Finale project for **Code with Glen (`@CodewithGlen`)** — Episode 6 of the 6-part *SOLID Principles in Java 21* series.

## What's Inside
- `LightSwitchBefore.java` & `LightSwitchAfter.java` — 10-line mini example decoupling `LightSwitch` from `LedBulb` using a `Switchable` interface + Constructor Injection.
- Complete 100% SOLID Java 21 `OrderProcessor` project (`Order`, `OrderValidator`, `InvoiceGenerator`, `PaymentMethod`, `RefundablePayment`, `CardPayment`, `PayPalPayment`, `UpiPayment`, `CashOnDeliveryPayment`, `OrderNotifier`, `InvoiceAttachmentSender`, `EmailNotifier`, `SmsNotifier`, `OrderRepository`, `MySqlOrderRepo`, `InMemoryOrderRepo`, `FakeNotifier`, `OrderProcessor`).
- `OrderDipTest.java` — Complete passing JUnit 5 test suite running end-to-end `OrderProcessor` in milliseconds with zero MySQL or SMTP server required.

## Run in Docker (Java 21 LTS)
```bash
docker run --rm --network none -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
