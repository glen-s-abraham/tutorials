# Java 21 Basics — Ep 2: Control Flow, Switch Expressions, and Loops

Companion code for Episode 2 of **Java 21 Basics for Developers** on [Code with Glen](https://www.youtube.com/@CodewithGlen).

## What This Example Demonstrates
1. **Classic `switch` Fall-Through Trap vs. Exhaustive Java 21 Switch Expressions** (JEP 361): returning values directly with arrow (`->`) syntax, comma-separated case labels, compile-time exhaustiveness on enums, and block `yield`.
2. **Choosing the Right Loop** (`for-each`, classic `for`, bounded `while`): matching each loop construct to real order-queue counting, indexed priority slots, and webhook exponential-backoff retries.
3. **Flat Control Flow with Guard Clauses, `continue`, and `break`**: eliminating arrow-head nesting when validating, skipping, or circuit-breaking an order batch.

## Run Locally (JDK 21 LTS)
```bash
chmod +x run.sh
./run.sh
```

## Run in Docker (`eclipse-temurin:21-jdk`)
```bash
docker run --rm -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
