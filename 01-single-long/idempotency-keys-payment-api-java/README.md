# Idempotency Keys in Java 21 (Zero Dependencies)

Companion code for **Code with Glen (@CodewithGlen)**: *Idempotency Keys in Java 21: Stop Duplicate Charges on Retries*.

## What This Demonstrates
- **Sealed State Machine (`PaymentModels.java`)**: Java 21 `record` + `sealed interface IdempotencyRecord permits InProgress, Completed` + SHA-256 request fingerprinting via `MessageDigest` & `HexFormat`.
- **Atomic In-Flight Locking (`IdempotencyStore.java`)**: `ConcurrentHashMap.putIfAbsent` prevents concurrent double-charges (`409 Conflict`), validates SHA-256 fingerprints (`422 Unprocessable Content`), replays cached `200 OK` receipts safely, and releases locks on transient `5xx` failures.
- **6 Verified Scenarios (`IdempotencyDemo.java`)**: Reproduces the naive double-charge bug, then proves idempotent capture, safe replay, payload mismatch rejection, a 2-thread `CountDownLatch` concurrent race test, and `503` rollback recovery.

## Run Locally or in Docker
```bash
docker run --rm -v "$PWD":/workspace -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
