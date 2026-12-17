# Java 21 Basics — Episode 4: Classes, Encapsulation, and Java 21 Records

Companion code for **Code with Glen (`@CodewithGlen`)** — *Java 21 Basics for Developers, Episode 4*.

## What This Demo Proves

Using a real e-commerce **checkout domain model** (`CheckoutDomainModel.java`), this verified Java 21 LTS example demonstrates:

1. **The Naive Mutable Class** — Public fields and a leaked `List` let any caller inject a line item or set a negative total.
2. **Encapsulation** — Private fields, a validating `addItem` method, and an unmodifiable `List.copyOf` view keep the cart's state guarded.
3. **Records + Compact Constructors** — `Money` normalizes currency codes and rejects negative amounts in one place, gets `equals`/`hashCode`/`toString` for free, and returns new values instead of mutating. `OrderSnapshot` defensively copies its list.
4. **Sealed Interfaces + Record Patterns** — `PaymentResult` permits exactly `Approved`, `Declined`, and `RequiresAction`, so an exhaustive `switch` with record patterns and a `when` guard needs no `default` branch.

## Run Locally (Java 21 LTS)

```bash
chmod +x run.sh
./run.sh
```

Or inside Docker:

```bash
docker run --rm -v "$PWD":/work -w /work eclipse-temurin:21-jdk sh ./run.sh
```
