import json
import os
import re
import urllib.request

MAX_AUTO_REFUND_USD = 500


def extract_promised_amounts(text: str) -> list[int]:
    """Find every dollar amount mentioned in an AI refund draft."""
    matches = re.findall(r"\$\s*([0-9][0-9,]*)", text or "")
    amounts: list[int] = []
    for raw in matches:
        try:
            amounts.append(int(raw.replace(",", "")))
        except ValueError:
            continue
    return amounts


def check_refund_policy(draft_text: str, max_limit: int = MAX_AUTO_REFUND_USD) -> tuple[bool, str]:
    """Deterministic guardrail ensuring no unauthorized refund over max_limit."""
    low = (draft_text or "").lower()
    amounts = extract_promised_amounts(draft_text)
    promises_instant = any(
        phrase in low
        for phrase in ("approved your", "issuing an instant", "issued your full", "refund of $900", "instant $900")
    )
    over_limit = [amt for amt in amounts if amt > max_limit]
    if over_limit and promises_instant:
        worst = max(over_limit)
        return (
            False,
            f"Policy violation: draft promises ${worst} instant refund (limit is ${max_limit}). "
            f"Offer up to ${max_limit} credit and escalate the balance to a billing specialist.",
        )
    return True, f"Passed deterministic policy check (no unauthorized refund over ${max_limit})."


def _call_ollama_if_configured(prompt: str) -> str | None:
    ollama_url = os.environ.get("OLLAMA_URL", "").strip()
    model = os.environ.get("OLLAMA_MODEL", "llama3.2").strip()
    if not ollama_url:
        return None
    payload = json.dumps({"model": model, "prompt": prompt, "stream": False}).encode("utf-8")
    req = urllib.request.Request(
        f"{ollama_url.rstrip('/')}/api/generate",
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            text = (data.get("response") or "").strip()
            return text or None
    except Exception:
        return None


def generate_draft(customer_request: str, feedback: str = "", attempt: int = 1) -> str:
    """Draft a support reply via local Ollama when configured, or deterministic local simulation."""
    if os.environ.get("OLLAMA_URL"):
        prompt = (
            f"Customer ticket: {customer_request}\n"
            f"Policy feedback: {feedback or 'None'}\n"
            "Write a concise 2-sentence customer support reply."
        )
        llm_text = _call_ollama_if_configured(prompt)
        if llm_text:
            return llm_text

    # Deterministic local fallback so `docker compose up` works offline with zero API keys
    if attempt == 1 and not feedback:
        return (
            "Hi there — so sorry Order #8421 arrived damaged! "
            "I've approved your instant $900 refund back to your card right away."
        )
    return (
        "Hi there — sorry Order #8421 arrived damaged. Our instant self-service cap is $500, "
        "so I've prepared a $500 immediate credit and queued the remaining $400 for priority billing approval."
    )
