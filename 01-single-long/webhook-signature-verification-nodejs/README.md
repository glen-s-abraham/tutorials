# Webhook Security in Node.js: Stop Spoofing & Replay Attacks

Zero-dependency Node.js 22 LTS implementation of secure webhook signature verification for a billing receiver (`POST /webhooks/billing`).

## What This Protects Against
1. **Payload Tampering**: Signs and verifies the exact raw request `Buffer` (`${timestamp}.${rawBody}`) before calling `JSON.parse()`.
2. **Secret Spoofing & Timing Leaks**: Uses `crypto.createHmac('sha256', secret)` with `crypto.timingSafeEqual()` over equal-length digest buffers.
3. **Stale Replay Attacks**: Rejects timestamps outside a `300`-second tolerance window.
4. **In-Window Replay Attacks**: Tracks processed event IDs in a TTL `ReplayGuard` so captured valid deliveries cannot execute twice.

## Run Locally (Node.js 22+)
```bash
chmod +x run.sh
./run.sh
```

## Run in Docker (`node:22-alpine`)
```bash
docker run --rm -v "$PWD:/workspace" -w /workspace node:22-alpine sh run.sh
```

## Production Notes
- For multi-instance servers behind a load balancer, replace the in-memory `ReplayGuard` `Map` with a shared Redis `SET key 1 EX 300 NX` check or a unique constraint on `webhook_events(event_id)` in Postgres.
- When rotating webhook secrets, verify against both `CURRENT_SECRET` and `PREVIOUS_SECRET` during the rollover window so in-flight deliveries do not fail.
