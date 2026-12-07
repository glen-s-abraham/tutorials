# S — Single Responsibility Principle in Java 21 (Ep 2): Stop Building God Classes

Companion Java 21 + JUnit 5 project for **Code with Glen (`@CodewithGlen`)** — Episode 2 of the 6-part *SOLID Principles in Java 21* series.

## What's Inside
- `StudentBefore.java` & `StudentAfter.java` — 10-line mini example refactoring a 3-job `Student` class into a Java 21 `record Student` + `GradeCalculator`, `StudentRepository`, and `ParentNotifier`.
- `Order.java`, `OrderValidator.java`, `InvoiceGenerator.java`, `EmailNotifier.java`, `OrderProcessor.java` — Refactored e-commerce project with validation, invoice formatting, and confirmation email cleanly separated into single-responsibility classes.
- `OrderSrpTest.java` — Passing JUnit 5 unit tests proving `OrderValidator` and `InvoiceGenerator` run independently in milliseconds with zero database required.

## Run in Docker (Java 21 LTS)
```bash
docker run --rm --network none -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
