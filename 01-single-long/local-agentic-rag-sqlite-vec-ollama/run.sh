#!/usr/bin/env sh
set -eu

python3 --version
python3 -m py_compile agentic_rag.py vector_store.py ollama_client.py demo_cli.py
python3 - <<'PY'
from vector_store import LocalSqliteVecStore, load_policy_chunks
from agentic_rag import run_agentic_rag
from demo_cli import TRICK_QUESTION

chunks = load_policy_chunks("sample_policy.txt")
store = LocalSqliteVecStore(chunks)
print(f"[VECTOR STORE] {store.backend} | chunks={len(chunks)}")

basic_top = store.search(TRICK_QUESTION, top_k=1)[0]
print(f"[BASIC RAG TOP CHUNK] {basic_top['section']} (score={basic_top['score']})")
assert "1.1" in basic_top["section"], f"Expected §1.1 domestic trap on basic lookup, got {basic_top['section']}"

res = run_agentic_rag(store, TRICK_QUESTION, max_retries=2)
print(f"[ATTEMPT 1] relevant={res['trace'][0]['grade']['relevant']} | chunk={res['trace'][0]['chunks'][0]['section']}")
print(f"[REWRITE]   query={res['trace'][1]['query']}")
print(f"[ATTEMPT 2] relevant={res['trace'][1]['grade']['relevant']} | chunk={res['trace'][1]['chunks'][0]['section']}")
print(f"[VERIFIED]  {res['verified']} | citation={res['citation']}")
assert res["verified"] is True
assert res["trace"][0]["grade"]["relevant"] is False
assert res["trace"][1]["grade"]["relevant"] is True
assert "4.3" in res["citation"]
PY
