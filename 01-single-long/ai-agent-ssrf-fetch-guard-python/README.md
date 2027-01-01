# Stop AI Agent SSRF Attacks: Safe URL Fetcher in Python 3.12

Zero-dependency Python 3.12 implementation showing why naive URL string blocklists fail for AI agent `fetch_url` tools, and how to defend against Server-Side Request Forgery (SSRF) using `ipaddress`, DNS validation, pinned-IP connections, and manual redirect hop checks.

## Files
- `naive_fetch.py` — Common string-blocklist mistake bypassed by decimal IPs (`2130706433`) and HTTP `302` redirects.
- `safe_fetch.py` — Hardened fetcher validating scheme, credentials, ports, all resolved DNS IPs (including IPv4-mapped IPv6), pinned-IP sockets, manual redirect hops, and max byte caps.
- `demo.py` — Self-contained local demo spinning up mock internal metadata + redirector servers.
- `test_safe_fetch.py` — `unittest` suite covering private/loopback/link-local IPs, mixed DNS answers, schemes, ports, and redirect hops.

## Run Locally or in Docker
```bash
docker run --rm --network none -v "$PWD:/workspace" -w /workspace python:3.12-slim sh /workspace/run.sh
```
