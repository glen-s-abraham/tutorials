# Consistent Hashing with Virtual Nodes in Node.js 22

Zero-dependency Node.js 22 LTS implementation comparing naive modulo cache routing (`hash(key) % N`) against a SHA-256 `ConsistentHashRing` with virtual nodes, `O(log M)` binary search, and proportional shard weights.

## Files
- `hash-ring.mjs` — `hash32()`, `ModuloRouter`, and `ConsistentHashRing` (with `addNode(id, weight)`, `removeNode(id)`, and binary-search `getNode(key)`).
- `verify.mjs` — Deterministic 10,000-key verification suite comparing scale-out (`4 -> 5` nodes), node crash (`4 -> 3` nodes), virtual-node skew (`vnodes=1` vs `vnodes=150`), and `2x` weighted capacity.
- `run.sh` — Entrypoint executed inside `node:22-alpine`.

## Run Locally
```bash
./run.sh
```

## Run in Docker (`node:22-alpine`)
```bash
docker run --rm --network none -v "$PWD:/workspace" -w /workspace node:22-alpine sh /workspace/run.sh
```
