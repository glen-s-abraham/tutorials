# Build an MCP Server From Scratch in Python (Pure JSON-RPC 2.0)

Companion verified code for **Code with Glen (`@CodewithGlen`)**.

This zero-dependency Python 3.12 project implements a **Model Context Protocol (MCP `2026-07-28`)** stdio server using only the Python standard library (`json`, `sys`, `subprocess`):

- `mcp_server.py` — Newline-delimited JSON-RPC 2.0 stdio server implementing `server/discover`, `tools/list`, `tools/call`, per-request `_meta` protocol version validation (`-32022`), protocol errors (`-32601` / `-32602`), self-correctable tool execution errors (`isError: true`), and strict `stderr`-only logging.
- `mcp_client_demo.py` — Launches `mcp_server.py` as a real subprocess over `stdin`/`stdout`/`stderr` pipes and verifies all 6 protocol scenarios plus `stderr` isolation.
- `run.sh` — Verification entrypoint tested in Docker (`python:3.12-slim`).

## Run Locally

```bash
chmod +x run.sh
./run.sh
```

## Run in Docker (`python:3.12-slim`)

```bash
docker run --rm -v "$PWD:/app" -w /app python:3.12-slim bash run.sh
```
