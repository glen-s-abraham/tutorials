# Java 21 Basics for Developers — Episode 00: Series Roadmap & Environment Check

Welcome to the companion repository for **Java 21 Basics for Developers** by **Code with Glen** (`@CodewithGlen`).

Every episode in this series ships with zero-dependency, self-contained Java 21 LTS code verified inside the official `eclipse-temurin:21-jdk` container.

## Series Roadmap

| Episode | Folder | Topic |
| :--- | :--- | :--- |
| **Ep 00** | `ep00-series-intro` | Series Roadmap, JDK 21 LTS Setup & Environment Check |
| **Ep 01** | `ep01-variables-and-types` | Variables, Primitives, and Type Inference with `var` |
| **Ep 02** | `ep02-control-flow-and-loops` | Control Flow, Switch Expressions, and Loops |
| **Ep 03** | `ep03-methods-and-scope` | Methods, Parameters, Overloading, and Variable Scope |
| **Ep 04** | `ep04-oop-classes-objects` | Classes, Encapsulation, and Java 21 Records |
| **Ep 05** | `ep05-collections-streams` | Collections and the Stream API in Practice |

## Prerequisites

- **JDK 21 LTS** (recommended: [Eclipse Temurin 21](https://adoptium.net/))
- Any terminal + IDE or editor of your choice (IntelliJ IDEA, VS Code, or Neovim)
- `git` to clone this companion repository

## Clone & Verify Your Setup

```bash
git clone https://github.com/glen-s-abraham/tutorials.git
cd tutorials/02-tutorials/java-basics/ep00-series-intro
./run.sh
```

`run.sh` checks `java -version`, `javac -version`, compiles `EnvCheck.java`, and confirms your local runtime is Java 21 or newer before you start Episode 1.
