# Connect Telegram to Local n8n Without HTTPS or Open Ports

Zero-dependency Node.js 22+ Telegram Long-Poller (`getUpdates`) wired cleanly into a locally self-hosted Docker Compose n8n instance and managed 24/7 via user `systemd` + `linger` — no public domain, no SSL reverse proxy, no open router ports, and no tunnel required.

## Files Included
- `poller.mjs` — Zero-dependency Node.js 22+ Telegram long-poller (atomic `state.json` offset persistence, `deleteWebhook` startup check, `chat_id` lock + `/start` auto-pairing, `callback_query` + `answerCallbackQuery`, `getFile` media download with 20 MB guard, local HTTP webhook forwarding).
- `docker-compose.yml` — Local LAN Docker Compose setup for n8n (`5678:5678`, `host.docker.internal:host-gateway`, `N8N_SECURE_COOKIE=false`).
- `workflow-telegram-poller-demo.json` — Ready-to-import n8n workflow (`Webhook onReceived` -> `Switch` -> outbound Telegram reply with inline buttons).
- `telegram-poller.service` — Headless Linux user `systemd` unit template.
- `.env.example` — Sanitized environment variables template.
- `verify-poller.mjs` + `run.sh` — Offline deterministic verification harness (runs inside `node:22-alpine` with zero secrets).

## Quick Verification (Zero Secrets)
```bash
sh run.sh
```

## Real Local Setup (A-to-Z)
1. **Create Bot with `@BotFather`**: Run `/newbot` and `/setcommands` (`start`, `status`, `run`).
2. **Configure `.env`**:
   ```bash
   cp .env.example .env
   chmod 600 .env
   # Paste your TELEGRAM_BOT_TOKEN (leave ALLOWED_CHAT_ID blank to auto-pair on first /start)
   ```
3. **Start Local n8n**:
   ```bash
   docker compose up -d
   ```
   Open `http://localhost:5678`, import `workflow-telegram-poller-demo.json`, and activate the workflow.
4. **Run the Poller 24/7 Headless (`systemd` + `linger`)**:
   ```bash
   mkdir -p ~/.config/systemd/user
   cp telegram-poller.service ~/.config/systemd/user/telegram-poller.service
   sudo loginctl enable-linger "$USER"
   systemctl --user daemon-reload
   systemctl --user enable --now telegram-poller.service
   ```
