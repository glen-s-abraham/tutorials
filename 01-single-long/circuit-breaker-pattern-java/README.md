# Circuit Breaker Pattern in Java 21 (Zero Dependencies)

Companion code for **Code with Glen (@CodewithGlen)**: *Circuit Breaker Pattern in Java 21: Stop Cascading Failures*.

## What This Builds
- **`CircuitBreaker.java`**: Thread-safe, zero-dependency Java 21 Circuit Breaker implementing `CLOSED`, `OPEN`, and `HALF_OPEN` state transitions, monotonic `System.nanoTime()` cooldown checks, sealed `CallResult<T>` records, single-probe thundering-herd protection in `HALF_OPEN`, and lock-free downstream execution.
- **`CheckoutResilienceDemo.java`**: Deterministic simulation comparing a naive direct caller against a circuit-breaker-protected checkout service calling a degraded Fraud Scoring API.

## Requirements
- Java 21 LTS (`eclipse-temurin:21-jdk`)

## Run Locally or in Docker
```bash
# Local Java 21
./run.sh

# Docker (zero local Java install required)
docker run --rm -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
