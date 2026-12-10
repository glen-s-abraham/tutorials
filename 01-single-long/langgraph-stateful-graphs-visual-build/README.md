# LangGraph Explained: Visual Self-Correcting Refund Agent (`@CodewithGlen`)

1-command Dockerized FastAPI + Server-Sent Events (SSE) visualizer backed by **LangGraph 1.3.1** (`StateGraph`, `MemorySaver`, `interrupt()`, and `Command(resume=...)`).

## What This Demo Proves
1. **Linear Chain Failure Mode (`/?mode=linear`):** A naive 3-step chain reads a `$900` refund request, blindly drafts an approval, and fires an unauthorized payout past the `$500` policy cap.
2. **LangGraph Cyclic State Machine (`/`):**
   - `draft_reply` drafts the initial response (Amber).
   - `policy_check` catches the `$900 > $500` violation (Red) and routes **backward** to `draft_reply` with feedback.
   - Pass 2 rewrites cleanly within the `$500` cap (`policy_check` turns Emerald).
   - `human_approval` calls `interrupt()` to freeze execution in the checkpointer (Blue — `WAITING FOR APPROVAL`).
   - Clicking **Approve & Resume Graph** calls `Command(resume={"approved": True})` so `send_reply` completes cleanly (Emerald).

## 1-Command Quickstart (Docker)
```bash
docker compose up --build
```
Then open `http://localhost:8088` (or `http://localhost:8088/?mode=linear` for the fragile linear chain comparison).

### Optional Local Ollama Integration
Set `OLLAMA_URL=http://host.docker.internal:11434` and `OLLAMA_MODEL=llama3.2` in `docker-compose.yml` to drive `draft_reply` with your local Ollama model. Without `OLLAMA_URL`, the app runs deterministically offline with zero API keys.

## Companion Video
- Channel: **Code with Glen** (`@CodewithGlen`)
- Video: *LangGraph Explained: Why Stateful Graphs Replaced AI Chains (Visual Build)*
