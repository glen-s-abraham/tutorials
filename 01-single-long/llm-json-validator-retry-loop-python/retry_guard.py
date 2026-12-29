"""Bounded self-correction retry loop with structured error feedback."""

from dataclasses import dataclass
import json
from typing import Callable

from schema_validator import extract_json_object, validate_ticket


@dataclass(frozen=True)
class ExtractionResult:
    status: str
    attempts: int
    data: dict | None
    errors: list[str]


def build_repair_prompt(base_prompt: str, raw_output: str, errors: list[str]) -> str:
    """Feed exact validation errors back to the model for targeted repair."""
    bullet_errors = "\n".join(f"- {err}" for err in errors)
    return (
        f"{base_prompt}\n\n"
        f"Your previous JSON failed strict validation:\n"
        f"{bullet_errors}\n\n"
        f"Previous output:\n{raw_output}\n\n"
        f"Return ONLY a single valid JSON object fixing every error."
    )


def run_validated_extraction(
    call_model: Callable[[str], str],
    base_prompt: str,
    max_attempts: int = 3,
) -> ExtractionResult:
    """Retry invalid LLM outputs up to max_attempts, then fail safely."""
    prompt = base_prompt
    last_errors: list[str] = []

    for attempt in range(1, max_attempts + 1):
        raw_output = call_model(prompt)

        try:
            payload = extract_json_object(raw_output)
        except (ValueError, json.JSONDecodeError) as exc:
            last_errors = [f"invalid JSON syntax: {exc}"]
            prompt = build_repair_prompt(base_prompt, raw_output, last_errors)
            continue

        errors = validate_ticket(payload)
        if not errors:
            return ExtractionResult("ACCEPTED", attempt, payload, [])

        last_errors = errors
        prompt = build_repair_prompt(base_prompt, raw_output, errors)

    return ExtractionResult("FALLBACK_HUMAN_REVIEW", max_attempts, None, last_errors)
