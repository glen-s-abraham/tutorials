# Vibe Coding vs. Agentic Coding — 20-Line Payment Bug Proof

Companion code for **Code with Glen** (`@CodewithGlen`):
*Vibe Coding vs. Agentic Coding: Why AI Prototypes Break*

## What This Demo Proves

1. **Vibe-Coded Version (`grantVibe`)**: Matches a Stripe checkout event to a user account using `email` alone. It compiles cleanly and passes a quick manual click test on a laptop, yet **silently drops 500 credits** when a real customer logs in with Gmail (`sam@gmail.com`) and pays with a work email (`sam@work.co`).
2. **Agentic Test Gate (`node:assert/strict`)**: An automated spec test simulates the cross-email checkout edge case, blocks the merge immediately, and verifies the fix using a persistent immutable `userId` (e.g., Stripe `client_reference_id`).

## Run Locally (Node.js 22 LTS)

```bash
node checkout-proof.js
```

Or run via the included verification script:

```bash
chmod +x run.sh && ./run.sh
```
