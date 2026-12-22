# Self-Hosted Smart Home Monitor: Uptime Kuma v2 + ntfy

One-command Docker Compose setup + IoT ping-retry tuner companion repository for **Code with Glen (@CodewithGlen)**.

## Quick Start

1. **Pin your smart-home hub's Static IP** in your router's DHCP / MAC-Based Assignment table (e.g., `192.168.1.36`).
2. **Start Uptime Kuma v2** on any always-on Linux mini-PC, Raspberry Pi, or NAS:
   ```bash
   docker compose up -d
   ```
3. **Generate a private random `ntfy` topic & verify tuned retry math:**
   ```bash
   chmod +x run.sh && ./run.sh
   ```
4. **Subscribe in the `ntfy` phone app** (`https://ntfy.sh`) to your generated topic, then open `http://<server-ip>:3001` and add a **Ping** monitor with:
   - Heartbeat Interval: `60s`
   - Retries: `6`
   - Heartbeat Retry Interval: `60s` *(6 consecutive minutes unreachable before firing DOWN)*
   - Per-ping Timeout: `5s` *(handles sleeping IoT Wi-Fi radios without false alarms)*
5. **Optional Nightly Smart-Plug Reboot:** Use the plug's **local Schedule** (`OFF 03:00` → `ON 03:01`, Power-On State = Always On) and add a matching **Maintenance Window** (`02:59–03:05` daily) in Uptime Kuma.

## Official Links
- Uptime Kuma: https://uptime.kuma.pet/ · https://github.com/louislam/uptime-kuma
- ntfy: https://ntfy.sh/ · https://docs.ntfy.sh/
