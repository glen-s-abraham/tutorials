# Java 21 Basics — Ep 1: Variables, Primitives, and Type Inference with `var`

Companion code for Episode 1 of **Java 21 Basics for Developers** on [Code with Glen](https://www.youtube.com/@CodewithGlen).

## What This Example Demonstrates
1. **Primitives vs. Reference Types** (`int`, `double`, `boolean` vs. `String`): value-copy semantics and why `String` comparisons must use `.equals()` instead of `==`.
2. **Local Variable Type Inference (`var`)** (JEP 286): compile-time static typing with cleaner local declarations like `Map.of(...)`.
3. **Production Numeric Pitfalls**:
   - Silent integer division truncation (`15 / 200 == 0`) fixed by widening an operand to `double`.
   - Silent 32-bit signed `int` overflow (`50_000_000 * 60 == -1294967296`) fixed by widening to `long` or failing fast with `Math.multiplyExact(...)`.

## Run Locally (JDK 21 LTS)
```bash
chmod +x run.sh
./run.sh
```

## Run in Docker (`eclipse-temurin:21-jdk`)
```bash
docker run --rm -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
