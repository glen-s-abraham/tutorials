# Ollama Complete Guide — Companion Code (`@CodewithGlen`)

Run local LLMs, customize models with a `Modelfile`, and call Ollama's local REST, OpenAI-compatible (`/v1`), and Anthropic-compatible (`/v1/messages`) APIs with zero external dependencies.

## Files
- `Modelfile` — Custom security-focused `code-reviewer` model built on `qwen3:8b` (`temperature 0.2`, `num_ctx 8192`)
- `review-client.mjs` — Calls `http://localhost:11434/api/chat` with `stream: false` and structured JSON schema `format`
- `compat-endpoints.mjs` — Demonstrates drop-in OpenAI (`/v1/chat/completions`) and Anthropic (`/v1/messages`) endpoints
- `verify-all.mjs` / `run.sh` — Offline Docker-verifiable test harness validating Modelfile structure and API request/response contracts

## Quick Start with a Running Ollama Daemon
```bash
ollama pull qwen3:8b
ollama create code-reviewer -f Modelfile
node review-client.mjs
node compat-endpoints.mjs
```

## Offline Verification (No GPU Required)
```bash
sh run.sh
```
