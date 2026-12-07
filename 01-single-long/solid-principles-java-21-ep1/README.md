# SOLID Principles in Java 21 (Ep 1): Why Clean Code Rots & The 5-Letter Fix

Companion Java 21 + JUnit 5 project for **Code with Glen (`@CodewithGlen`)** — Episode 1 of the 6-part *SOLID Principles in Java 21* series.

## What's Inside
- `OrderProcessor.java` — The "Day 1" 43-line spaghetti class doing 5 jobs in one method (validation, hardcoded `CARD`/`PAYPAL` payments, hardcoded `new MySqlOrderRepo()`, invoice formatting, and hardcoded `new SmtpMailer()`).
- `MySqlOrderRepo.java` & `SmtpMailer.java` — Concrete infrastructure classes that attempt real TCP socket connections (`127.0.0.1:3306` and `127.0.0.1:2525`).
- `OrderProcessorTest.java` — A JUnit 5 test suite proving why tight coupling breaks unit tests: `rejectsNegativeOrderAmount()` passes, while `acceptsValidCardOrder()` crashes trying to reach a live MySQL database.
- `run.sh` — Compiles all classes on Java 21 LTS and runs JUnit 5 to reproduce the exact crash deterministically.

## Run Locally or in Docker (Java 21 LTS)
```bash
docker run --rm --network none -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
