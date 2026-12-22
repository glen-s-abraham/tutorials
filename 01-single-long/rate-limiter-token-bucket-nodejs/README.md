# Fixed Window vs. Token Bucket Rate Limiter in Node.js 22

Zero-dependency Node.js 22 LTS implementation comparing a naive **Fixed Window Counter** against a production-style **Token Bucket** rate limiter using monotonic `process.hrtime.bigint()`, lazy refill, per-API-key isolation, and idle bucket eviction.

## What This Demo Proves

1. **Boundary Burst Attack (10 req / 10s quota)**: Sending 10 requests at `t = 9.8s` and 10 requests at `t = 10.1s` (20 requests in 0.3s) tricks `FixedWindowLimiter` into allowing **20/20** (2.0x the quota), while `TokenBucket` caps the burst at **10/20** and returns HTTP `429` with `Retry-After: 1s`.
2. **Smooth Continuous Refill**: Advancing the monotonic clock by `+3.5s` refills `3.5` tokens—allowing 3 requests immediately and rejecting the 4th with `Retry-After: 1s`.
3. **Per-Tenant Isolation & Idle Eviction**: Exhausting `acme_checkout_prod` does not throttle `northstar_billing_prod`, and `pruneIdle(1800)` evicts inactive keys so memory stays bounded.

## Prerequisites

- **Node.js 22 LTS** (tested in `node:22-alpine`)
- Zero external npm packages required

## Run Locally

```bash
chmod +x run.sh
./run.sh
```
