# Stop Broken LLM JSON: Schema Validator & Retry Loop (Python 3.12)

Zero-dependency Python 3.12 implementation showing how to safely parse, strictly validate, and deterministically retry structured JSON returned by Large Language Models (LLMs).

## What This Proves
1. **Markdown Fence Extraction**: `extract_json_object()` strips code fences and uses `json.JSONDecoder().raw_decode()` to avoid `JSONDecodeError` crashes without unsafe `eval()`.
2. **Strict Schema Enforcement**: `validate_ticket()` enforces required fields, rejects prompt-injected extra keys, checks enum allowlists, enforces numeric bounds, and explicitly guards against Python's `isinstance(True, int) == True` pitfall.
3. **Bounded Self-Correction Loop**: `run_validated_extraction()` feeds exact validation errors back into a repair prompt, caps retries at `max_attempts=3`, and falls back safely to `FALLBACK_HUMAN_REVIEW`.

## Run Locally or in Docker
```bash
docker run --rm -v "$PWD:/app" -w /app python:3.12-slim sh run.sh
```
