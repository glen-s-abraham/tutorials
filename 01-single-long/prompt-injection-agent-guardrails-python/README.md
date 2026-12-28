# Stop Prompt Injection in AI Agents: Deterministic Policy Guardrail (Python 3.12)

Companion code for the **Code with Glen (@CodewithGlen)** tutorial on defending tool-using AI agents against direct and indirect prompt injection (OWASP LLM01 & LLM06).

## What This Demonstrates
1. Why system-prompt warnings and keyword regex filters fail against paraphrased indirect prompt injection embedded inside untrusted tickets or documents.
2. How an out-of-band deterministic `ToolPolicyEngine` enforces:
   - **Untrusted-data taint tracking** (`TrustLevel.UNTRUSTED_DATA`)
   - **Strict outbound domain allowlists** (`@acme-support.internal`)
   - **Programmatic numeric caps** (`max_auto_refund_usd = 250.0`)
   - **Constant-time HMAC-SHA256 human approval verification** (`hmac.compare_digest`)
   - **Structured audit logging** for every tool decision

## Run Locally (Zero External Dependencies)
Requires Python 3.12+:

```bash
chmod +x run.sh
./run.sh
```
