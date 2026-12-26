# Local n8n + Telegram Human-in-the-Loop AI Agent (Zero Public Ports)

Turn an idle Linux laptop or home server into a private, self-hosted **Human-in-the-Loop (HITL)** AI automation server controlled from Telegram — with **zero exposed router ports**, a **custom native n8n node** (`AgyAgent`), multi-turn edit loops (`conversationId`), and **WYSIWYG one-tap publishing**.

## Architecture at a Glance

1. **Zero Public Ports (Telegram Long Polling):** `telegram-poller.mjs` makes outbound `getUpdates` HTTPS calls behind home NAT, enforces a strict `ALLOWED_CHAT_ID` allowlist, and forwards updates locally to n8n (`http://127.0.0.1:5678/webhook/telegram-inbox`).
2. **4-State HITL Approval Loop:**
   - `COLLECTING` — Batch multi-message notes and media links in Telegram before building.
   - `BUILDING` — Dockerized n8n calls the host HTTP bridge at `http://host.docker.internal:8787/run`.
   - `AWAITING_APPROVAL` — Bot delivers the staged preview + SHA-256 checksum + inline buttons `[Post] [Edit] [Discard]`.
   - `REVISING` — Tapping `[Edit]` resumes the exact `conversationId` on the host CLI agent and refreshes the staged preview.
   - `PUBLISHED` — Tapping `[Post]` verifies the staged artifact SHA-256 matches the approved preview byte-for-byte before publishing (WYSIWYG).
3. **Hardened Docker-to-Host Bridge:** Zero external npm dependencies on Node.js 22+ (`bridge-server.mjs`), binding only to the local/Docker bridge interface with timing-safe Bearer auth, a single-lane FIFO concurrency queue, strict JSON Schema validation, and a 20-minute render timeout (`1200000ms`).
4. **Custom Native n8n Node (`AgyAgent`):** CommonJS `.node.js` + `.credentials.js` mounted read-only via `N8N_CUSTOM_EXTENSIONS=/home/node/.n8n/custom` with `Fast` / `Balanced` / `Deep` model presets, effort controls, and `usableAsTool: true`.

## 1-Command Quick Start (Sanitized Demo Mode)

```bash
cp .env.example .env
# Edit .env with your own random 32-byte BRIDGE_BEARER_TOKEN (mock mode needs no real Telegram token for local verification)

# 1. Run the zero-dependency end-to-end verification suite (Node.js 22+)
./run.sh

# 2. Start the host HTTP bridge (mock mode by default — safe, zero external calls)
node bridge-server.mjs

# 3. Start self-hosted n8n with the custom AgyAgent node mounted (bound to 127.0.0.1 only)
docker compose up -d
```

Open `http://127.0.0.1:5678` and import `n8n-workflow.sanitized.json`.

## Optional: Interactive Visual Demo UI (Telegram + n8n Canvas)

Run the self-contained local UI wired to the real bridge & HITL state machine:

```bash
node server.mjs
# Open http://127.0.0.1:4173
```

## Docker-Bridge-Only Firewall Rule (Linux / UFW)

Never bind the host bridge to `0.0.0.0` without firewalling external interfaces. Bind `BRIDGE_BIND_HOST` to your Docker bridge gateway IP (commonly `172.17.0.1`) and restrict port `8787` to the `docker0` interface:

```bash
sudo ufw allow in on docker0 to any port 8787 proto tcp
sudo ufw deny 8787/tcp
```

## Long Polling vs. Public HTTPS Webhooks (n8n Telegram Trigger)

| Mode | Public Ports Needed? | How It Works | Best For |
| --- | --- | --- | --- |
| **Long Polling (`telegram-poller.mjs`)** | **Zero** | Outbound `getUpdates` (`timeout=30`) behind home NAT | Private home servers & old laptops |
| **Public HTTPS Webhook (Tailscale Funnel / Cloudflare Tunnel)** | Outbound tunnel, public HTTPS endpoint | Set `WEBHOOK_URL` in n8n so native `Telegram Trigger` registers `setWebhook` | Native n8n trigger UX without a sidecar poller |

> **Note:** Telegram allows only one update delivery mode per bot token. Clear any webhook via `deleteWebhook` before switching to `getUpdates` long polling.
