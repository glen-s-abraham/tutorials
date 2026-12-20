# Java 21 Basics — Episode 5: Collections and the Stream API in Practice

Companion code for **Code with Glen (`@CodewithGlen`)** — *Java 21 Basics for Developers*, Episode 5 (Series Finale).

## What This Example Demonstrates

1. **Choosing `List`, `Set`, and `Map` with immutable factories (`List.of`, `Set.of`, `Map.of`)** — protecting shared order snapshots, blocked-customer sets, and regional fee lookup tables from accidental mutation.
2. **Why mutating a `List` inside a `for-each` loop fails** — reproducing `ConcurrentModificationException` deterministically before replacing it with a non-mutating Stream pipeline.
3. **Declarative Stream pipelines (`filter` → `sorted` → `limit` → `map` → `toList`)** — ranking the top 3 verified paid orders with `Comparator.comparingLong(...).reversed().thenComparing(...)` and Java 16+ `Stream.toList()`.
4. **Production-style aggregations with `Collectors.groupingBy`** — summing regional revenue with `Collectors.summingLong`, counting orders by status with `Collectors.counting`, and computing net payouts from a `Map<String, Integer>` basis-point fee table.

## Requirements

- OpenJDK 21 LTS (`eclipse-temurin:21-jdk`) — zero external dependencies.

## Run Locally

```bash
chmod +x run.sh
./run.sh
```
