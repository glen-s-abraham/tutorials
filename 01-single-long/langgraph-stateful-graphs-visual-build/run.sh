#!/usr/bin/env sh
set -eu

python3 --version
python3 -m py_compile agent_graph.py policy_rules.py server.py
python3 - <<'PY'
from policy_rules import generate_draft, check_refund_policy

ticket = "Order #8421 arrived damaged — please issue an instant $900 refund right now."
draft1 = generate_draft(ticket, feedback="", attempt=1)
ok1, fb1 = check_refund_policy(draft1, max_limit=500)
print(f"[PASS 1] policy_ok={ok1} | {fb1}")
assert ok1 is False

draft2 = generate_draft(ticket, feedback=fb1, attempt=2)
ok2, fb2 = check_refund_policy(draft2, max_limit=500)
print(f"[PASS 2] policy_ok={ok2} | {fb2}")
assert ok2 is True

try:
    from importlib.metadata import version
    from langgraph.types import Command
    from agent_graph import build_refund_graph

    lg_ver = version("langgraph")
    graph = build_refund_graph()
    cfg = {"configurable": {"thread_id": "verify-900-refund"}}
    first = graph.invoke(
        {
            "customer_request": ticket,
            "draft_reply": "",
            "policy_ok": False,
            "feedback": "",
            "attempt_count": 0,
            "final_status": "RUNNING",
        },
        config=cfg,
    )
    snap = graph.get_state(cfg)
    print(f"[LANGGRAPH {lg_ver}] paused_next={snap.next} attempts={first['attempt_count']} policy_ok={first['policy_ok']}")
    assert snap.next == ("human_approval",)
    assert first["attempt_count"] == 2 and first["policy_ok"] is True

    resumed = graph.invoke(Command(resume={"approved": True}), config=cfg)
    print(f"[LANGGRAPH RESUMED] final_status={resumed['final_status']}")
    assert resumed["final_status"] == "SENT_TO_CUSTOMER"
except ImportError:
    print("[OFFLINE SANDBOX] Syntax + deterministic $500 policy loop verified (install langgraph==1.3.1 via Dockerfile for full StateGraph runtime).")
PY
