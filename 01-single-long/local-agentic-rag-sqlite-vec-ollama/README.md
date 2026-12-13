# Private Local Agentic RAG ($0 Cloud APIs) — `@CodewithGlen`

A lean, zero-bloat ~40-line Corrective RAG (CRAG) loop running **100% locally** using Python 3.12, **`sqlite-vec 0.1.9`**, and **Ollama** structured JSON outputs (`qwen2.5:3b` + `nomic-embed-text`).

## What This Demo Proves
- **Basic Local RAG (`--mode=basic`):** Grabs the top naive vector match (`§1.1 Domestic Travel`) for *"Can contractors expense international flights without VP approval?"* and hallucinates a confident wrong **"YES"**.
- **Local Agentic RAG (`--mode=agentic`):**
  1. **Attempt 1:** Retrieves `§1.1`, calls `grade_chunks()` with Ollama JSON schema → returns `{"relevant": false}`.
  2. **Rewrite:** Calls `rewrite_query()` to target `"international airfare exceptions written Vice President sign-off"`.
  3. **Attempt 2:** Retrieves `§4.3 International Airfare Exceptions` → grader returns `{"relevant": true}`.
  4. **Generate & Cite:** Outputs verified **"NO — requires written VP sign-off (§4.3)"**.

## 1-Command Quickstart (Docker)
```bash
docker compose up --build
```

### Connect Your Local Ollama (Optional)
1. Install Ollama and pull a fast 3B model + local embeddings:
   ```bash
   ollama pull qwen2.5:3b
   ollama pull nomic-embed-text
   ```
2. Set `OLLAMA_URL=http://host.docker.internal:11434` in `docker-compose.yml` and run `docker compose up`.

## Honest Trade-Offs ("$0 APIs" Conditions Applied)
- **Zero cloud API bills or data leaks**, but you trade that for **local hardware/RAM** (~8 GB RAM min for 3B models; 16 GB+ for 7B–8B), **electricity**, and **2x–3x higher query latency** due to grading + retry passes.
- Always enforce `MAX_RETRIES = 2` so a failing relevance check never loops forever.
