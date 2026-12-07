# L — Liskov Substitution Principle in Java 21 (Ep 4): Stop Surprise Runtime Crashes

Companion Java 21 + JUnit 5 project for **Code with Glen (`@CodewithGlen`)** — Episode 4 of the 6-part *SOLID Principles in Java 21* series.

## What's Inside
- `BankAccountBefore.java` & `BankAccountAfter.java` — Real finance LSP example replacing a crashing `FixedDepositBefore.withdraw()` with honest `BankAccount` and `WithdrawableAccount` contracts.
- `BrokenPaymentDemo.java` — Demonstrates the runtime `UnsupportedOperationException` landmine when `CashOnDelivery` is forced to implement `refund()`.
- `PaymentMethod.java`, `RefundablePayment.java`, `CashOnDeliveryPayment.java`, `RefundService.java`, `OrderProcessor.java` — Compile-time safe LSP hierarchy.
- `OrderLspTest.java` — JUnit 5 test suite proving both the before-crash and the safe after-fix.

## Run in Docker (Java 21 LTS)
```bash
docker run --rm --network none -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
