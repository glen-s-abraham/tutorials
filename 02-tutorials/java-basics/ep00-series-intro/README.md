# Java 21 Basics for Developers — Ep 00: Series Roadmap & Setup

Welcome to the companion repository for **Java 21 Basics for Developers** by **Code with Glen** (`@CodewithGlen`).

Every episode in this series uses **Java 21 LTS** (`eclipse-temurin:21-jdk`) with zero external dependencies and production-style backend examples (request metrics, HTTP/order routing, immutable domain DTOs, and log/order aggregation).

## Series Roadmap

| Episode | Topic | What You'll Build & Verify |
| :--- | :--- | :--- |
| **Ep 00** | Series Roadmap, Setup & What We'll Build | Verify Java 21 LTS toolchain + environment readiness probe (`EnvCheck.java`) |
| **Ep 01** | Variables, Primitives, and Type Inference with `var` | Request-metrics calculator avoiding integer division & 32-bit overflow bugs |
| **Ep 02** | Control Flow, Switch Expressions, and Loops | Exhaustive Java 21 `switch` expressions for HTTP/order status routing + guard clauses |
| **Ep 03** | Methods, Parameters, Overloading, and Variable Scope | Reusable validation helpers & pass-by-value behavior on primitives vs mutable references |
| **Ep 04** | Classes, Encapsulation, and Java 21 Records | Immutable domain DTOs with compact constructors + `sealed` interfaces |
| **Ep 05** | Collections and the Stream API in Practice | Immutable `List`/`Set`/`Map` factories + `filter`/`map`/`groupingBy` order & log pipelines |

## Prerequisites

- **JDK 21 LTS** (e.g., [Eclipse Temurin 21](https://adoptium.net/))
- **Git** and a terminal (`bash`, `zsh`, or PowerShell)
- Any editor or IDE (VS Code, IntelliJ IDEA, or Neovim)

## Clone & Verify Your Environment

```bash
git clone https://github.com/glen-s-abraham/tutorials.git
cd tutorials/02-tutorials/java-basics/ep00-series-intro
chmod +x run.sh
./run.sh
```

Or run the exact Docker sandbox check used to verify this episode:

```bash
docker run --rm -v "$(pwd):/workspace" -w /workspace eclipse-temurin:21-jdk sh /workspace/run.sh
```
