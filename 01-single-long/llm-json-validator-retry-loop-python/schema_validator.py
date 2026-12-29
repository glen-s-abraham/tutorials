"""Zero-dependency RFC 8259 JSON extractor and strict schema validator."""

import json
import re

FENCE_RE = re.compile(r"```(?:json)?\s*(.*?)\s*```", re.DOTALL | re.IGNORECASE)

ALLOWED_PRIORITIES = ("P1", "P2", "P3")
ALLOWED_DEPARTMENTS = ("billing", "auth", "shipping")
REQUIRED_FIELDS = (
    "ticket_id",
    "priority",
    "department",
    "refund_cents",
    "needs_human",
)
MAX_REFUND_CENTS = 50_000


def extract_json_object(raw_text: str) -> dict:
    """Extract the first strict JSON object from raw LLM output."""
    text = raw_text.strip()
    match = FENCE_RE.search(text)
    if match:
        text = match.group(1).strip()

    start = text.find("{")
    if start == -1:
        raise ValueError("no JSON object found in model output")

    decoder = json.JSONDecoder()
    parsed, _ = decoder.raw_decode(text, start)
    if not isinstance(parsed, dict):
        raise ValueError("top-level JSON value must be an object")
    return parsed


def validate_ticket(payload: dict) -> list[str]:
    """Validate support triage JSON against a strict allowlist schema."""
    errors: list[str] = []

    missing = [k for k in REQUIRED_FIELDS if k not in payload]
    for key in missing:
        errors.append(f"missing required field: {key}")

    extra = sorted(set(payload.keys()) - set(REQUIRED_FIELDS))
    for key in extra:
        errors.append(f"unexpected field not allowed: {key}")

    tid = payload.get("ticket_id")
    if "ticket_id" in payload and (not isinstance(tid, str) or not tid.strip()):
        errors.append("ticket_id must be a non-empty string")

    prio = payload.get("priority")
    if "priority" in payload and prio not in ALLOWED_PRIORITIES:
        errors.append(f"priority must be one of {ALLOWED_PRIORITIES}")

    dept = payload.get("department")
    if "department" in payload and dept not in ALLOWED_DEPARTMENTS:
        errors.append(f"department must be one of {ALLOWED_DEPARTMENTS}")

    refund = payload.get("refund_cents")
    if "refund_cents" in payload:
        # In Python, bool subclasses int: isinstance(True, int) is True!
        if isinstance(refund, bool) or not isinstance(refund, int):
            errors.append("refund_cents must be an integer, not bool or string")
        elif refund < 0 or refund > MAX_REFUND_CENTS:
            errors.append(f"refund_cents must be between 0 and {MAX_REFUND_CENTS}")

    needs_human = payload.get("needs_human")
    if "needs_human" in payload and not isinstance(needs_human, bool):
        errors.append("needs_human must be a boolean")

    return errors
