"""Deterministic proof of 4 production LLM JSON failure & recovery cases."""

import json

from retry_guard import run_validated_extraction

BASE_PROMPT = "Classify customer ticket TKT-4091 into strict support JSON."


def scripted_model(responses: list[str]):
    """Simulate an LLM returning a deterministic sequence of responses."""
    it = iter(responses)
    return lambda _prompt: next(it)


def main() -> None:
    print("=== LLM JSON Validator & Retry Loop (Python 3.12) ===\n")

    # Case 1: Markdown fences crash naive json.loads(), guard extracts cleanly
    fenced_reply = (
        "Sure! Here is the classified ticket:\n"
        "```json\n"
        '{"ticket_id":"TKT-4091","priority":"P1","department":"billing",'
        '"refund_cents":2900,"needs_human":false}\n'
        "```"
    )
    try:
        json.loads(fenced_reply)
    except json.JSONDecodeError as err:
        print(f"[1] NAIVE json.loads()  -> CRASHED: {err.msg}")

    res1 = run_validated_extraction(scripted_model([fenced_reply]), BASE_PROMPT)
    print(f"[1] GUARDED EXTRACTOR   -> {res1.status} (attempt {res1.attempts})")

    # Case 2: Hallucinated enum + Python bool-as-int trap -> auto-repaired
    bad_types = (
        '{"ticket_id":"TKT-4091","priority":"URGENT","department":"billing",'
        '"refund_cents":true,"needs_human":false}'
    )
    fixed_types = (
        '{"ticket_id":"TKT-4091","priority":"P1","department":"billing",'
        '"refund_cents":2900,"needs_human":false}'
    )
    res2 = run_validated_extraction(
        scripted_model([bad_types, fixed_types]), BASE_PROMPT
    )
    print(f"[2] TYPE/ENUM REPAIR    -> {res2.status} (attempt {res2.attempts})")

    # Case 3: Prompt-injected extra key blocked by strict allowlist -> repaired
    injected = (
        '{"ticket_id":"TKT-4091","priority":"P2","department":"billing",'
        '"refund_cents":1500,"needs_human":false,"auto_approve_refund":true}'
    )
    clean_ticket = (
        '{"ticket_id":"TKT-4091","priority":"P2","department":"billing",'
        '"refund_cents":1500,"needs_human":true}'
    )
    res3 = run_validated_extraction(
        scripted_model([injected, clean_ticket]), BASE_PROMPT
    )
    print(f"[3] EXTRA KEY BLOCKED   -> {res3.status} (attempt {res3.attempts})")

    # Case 4: Persistently broken output hits max_attempts=3 -> safe fallback
    broken = ['{"ticket_id": "TKT-4091", "priority":'] * 3
    res4 = run_validated_extraction(scripted_model(broken), BASE_PROMPT, max_attempts=3)
    print(
        f"[4] MAX RETRY GUARD     -> {res4.status} "
        f"(after {res4.attempts} attempts; errors={len(res4.errors)})"
    )

    assert res1.status == "ACCEPTED" and res1.attempts == 1
    assert res2.status == "ACCEPTED" and res2.attempts == 2
    assert res3.status == "ACCEPTED" and res3.attempts == 2
    assert res4.status == "FALLBACK_HUMAN_REVIEW" and res4.attempts == 3
    print("\nALL 4 PRODUCTION GUARDRAIL CHECKS PASSED.")


if __name__ == "__main__":
    main()
