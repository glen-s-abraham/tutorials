# I — Interface Segregation Principle in Java 21 (Ep 5): Kill Bloated Fat Interfaces

Companion Java 21 + JUnit 5 project for **Code with Glen (`@CodewithGlen`)** — Episode 5 of the 6-part *SOLID Principles in Java 21* series.

## What's Inside
- `OfficeBefore.java` & `OfficeAfter.java` — 10-line mini example splitting a fat `OfficeMachine` into `Printer`, `Scanner`, and `FaxMachine`.
- `NotificationBefore.java` — Fat `NotificationService` forcing `SmsNotifier` to fake HTML and PDF methods.
- `OrderNotifier.java`, `InvoiceAttachmentSender.java`, `SmsNotifier.java`, `EmailNotifier.java`, `OrderProcessor.java` — Clean ISP refactor with zero dead methods.
- `OrderIspTest.java` — Passing JUnit 5 suite proving both `SmsNotifier` and `EmailNotifier` work cleanly.

## Run in Docker (Java 21 LTS)
```bash
docker run --rm --network none -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
