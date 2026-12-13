import json
import os
import urllib.request


def _ollama_chat(prompt: str, fmt: dict | None = None) -> str | None:
    url = os.environ.get("OLLAMA_URL", "").strip()
    if not url:
        return None
    model = os.environ.get("OLLAMA_MODEL", "qwen2.5:3b").strip()
    body: dict = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "stream": False,
        "options": {"temperature": 0},
    }
    if fmt is not None:
        body["format"] = fmt
    req = urllib.request.Request(
        f"{url.rstrip('/')}/api/chat",
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return (data.get("message", {}).get("content") or "").strip() or None
    except Exception:
        return None


def ollama_json(prompt: str, schema: dict, mode: str = "grade") -> dict:
    """Calls Ollama structured JSON output (format=schema), with offline deterministic fallback."""
    live = _ollama_chat(prompt, fmt=schema)
    if live:
        try:
            parsed = json.loads(live)
            if isinstance(parsed, dict) and "relevant" in parsed:
                return parsed
        except json.JSONDecodeError:
            pass

    low = prompt.lower()
    if "cross-border & overseas airfare exceptions" in low and "written executive vice president authorization" in low:
        return {
            "relevant": True,
            "reason": "Section 4.3 explicitly defines overseas airfare written VP authorization rules.",
        }
    return {
        "relevant": False,
        "reason": "Chunk only covers DOMESTIC flights (§1.1), not international/overseas exceptions.",
    }


def ollama_text(prompt: str, mode: str = "answer") -> str:
    """Calls local Ollama /api/chat, with deterministic local fallback for zero-key Docker demos."""
    live = _ollama_chat(prompt)
    if live:
        return live

    if mode == "basic":
        return (
            "YES — According to §1.1, contractors can expense flights up to $1,200 "
            "without VP approval through the company portal."
        )
    if mode == "rewrite":
        return "cross-border overseas airfare exceptions written executive vice president authorization ineligible reimbursement"
    if mode == "answer_verified":
        return (
            "NO — Contractors CANNOT expense international flights without approval. "
            "Written Executive Vice President (VP) authorization is required 5 business days before ticketing "
            "(Source: §4.3 Cross-Border & Overseas Airfare Exceptions)."
        )
    return "Not found in your documents."
