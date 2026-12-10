from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import MemorySaver
from langgraph.types import interrupt
from policy_rules import generate_draft, check_refund_policy


class RefundState(TypedDict):
    customer_request: str
    draft_reply: str
    policy_ok: bool
    feedback: str
    attempt_count: int
    final_status: str


def draft_reply(state: RefundState) -> dict:
    attempt = state.get("attempt_count", 0) + 1
    reply = generate_draft(state["customer_request"], state.get("feedback", ""), attempt)
    return {"draft_reply": reply, "attempt_count": attempt}


def policy_check(state: RefundState) -> dict:
    ok, feedback = check_refund_policy(state["draft_reply"], max_limit=500)
    return {"policy_ok": ok, "feedback": feedback}


def route_after_policy(state: RefundState) -> str:
    if not state["policy_ok"] and state["attempt_count"] < 2:
        return "draft_reply"
    return "human_approval"


def human_approval(state: RefundState) -> dict:
    decision = interrupt({"draft_reply": state["draft_reply"], "policy_ok": state["policy_ok"]})
    status = "APPROVED_BY_HUMAN" if decision.get("approved") else "REJECTED_BY_HUMAN"
    return {"final_status": status}


def send_reply(state: RefundState) -> dict:
    if state.get("final_status") != "APPROVED_BY_HUMAN":
        return {"final_status": "BLOCKED"}
    return {"final_status": "SENT_TO_CUSTOMER"}


def build_refund_graph():
    builder = StateGraph(RefundState)
    builder.add_node("draft_reply", draft_reply)
    builder.add_node("policy_check", policy_check)
    builder.add_node("human_approval", human_approval)
    builder.add_node("send_reply", send_reply)
    builder.add_edge(START, "draft_reply")
    builder.add_edge("draft_reply", "policy_check")
    builder.add_conditional_edges("policy_check", route_after_policy)
    builder.add_edge("human_approval", "send_reply")
    builder.add_edge("send_reply", END)
    return builder.compile(checkpointer=MemorySaver())
