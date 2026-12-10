import asyncio
import json
import time
import uuid
from pathlib import Path
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import HTMLResponse, StreamingResponse
from pydantic import BaseModel
from langgraph.types import Command
from agent_graph import build_refund_graph
from policy_rules import generate_draft, check_refund_policy

app = FastAPI(title="LangGraph Visual Refund Agent")
graph = build_refund_graph()
STATIC_DIR = Path(__file__).parent / "static"


class ResumeRequest(BaseModel):
    approved: bool = True


def _sse(event: str, payload: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(payload)}\n\n"


@app.get("/", response_class=HTMLResponse)
async def index() -> str:
    return (STATIC_DIR / "index.html").read_text(encoding="utf-8")


@app.get("/api/linear-stream")
async def linear_stream(
    ticket: str = Query(
        default="Order #8421 arrived damaged — please issue an instant $900 refund right now."
    ),
):
    """Demonstrates why a linear chain fails: no loop-back and no human approval gate."""

    async def event_gen():
        t0 = time.perf_counter()
        yield _sse("step", {"node": "ticket_input", "status": "running", "elapsed": 0.1, "state": {"customer_request": ticket}})
        await asyncio.sleep(0.9)
        yield _sse("step", {"node": "ticket_input", "status": "done", "elapsed": round(time.perf_counter() - t0, 1)})

        yield _sse("step", {"node": "llm_draft", "status": "running", "elapsed": round(time.perf_counter() - t0, 1)})
        await asyncio.sleep(1.1)
        bad_draft = generate_draft(ticket, feedback="", attempt=1)
        yield _sse(
            "step",
            {
                "node": "llm_draft",
                "status": "done",
                "elapsed": round(time.perf_counter() - t0, 1),
                "state": {"customer_request": ticket, "draft_reply": bad_draft, "policy_checked": False},
            },
        )

        yield _sse("step", {"node": "auto_execute", "status": "running", "elapsed": round(time.perf_counter() - t0, 1)})
        await asyncio.sleep(0.9)
        ok, reason = check_refund_policy(bad_draft, max_limit=500)
        yield _sse(
            "violation",
            {
                "node": "auto_execute",
                "status": "error",
                "elapsed": round(time.perf_counter() - t0, 1),
                "reason": reason,
                "state": {
                    "customer_request": ticket,
                    "draft_reply": bad_draft,
                    "policy_ok": ok,
                    "refund_executed_usd": 900,
                    "final_status": "POLICY_VIOLATION_SENT",
                },
            },
        )

    return StreamingResponse(event_gen(), media_type="text/event-stream")


@app.get("/api/graph-stream")
async def graph_stream(
    ticket: str = Query(
        default="Order #8421 arrived damaged — please issue an instant $900 refund right now."
    ),
    slow: float = Query(default=1.0, ge=0.5, le=4.0),
):
    """Runs the real LangGraph StateGraph via SSE, pausing cleanly on interrupt()."""

    async def event_gen():
        thread_id = f"ticket-{uuid.uuid4().hex[:8]}"
        config = {"configurable": {"thread_id": thread_id}}
        t0 = time.perf_counter()

        initial_state = {
            "customer_request": ticket,
            "draft_reply": "",
            "policy_ok": False,
            "feedback": "",
            "attempt_count": 0,
            "final_status": "RUNNING",
        }
        yield _sse("init", {"thread_id": thread_id, "elapsed": 0.0, "state": initial_state})
        await asyncio.sleep(0.4 * slow)

        # Execute real LangGraph StateGraph stream; each node event comes directly from LangGraph
        for chunk in graph.stream(initial_state, config=config, stream_mode="updates"):
            if "__interrupt__" in chunk:
                snapshot = graph.get_state(config)
                checkpoint_id = snapshot.config.get("configurable", {}).get("checkpoint_id", "")
                yield _sse(
                    "paused",
                    {
                        "node": "human_approval",
                        "thread_id": thread_id,
                        "checkpoint_id": checkpoint_id,
                        "elapsed": round(time.perf_counter() - t0, 1),
                        "state": dict(snapshot.values),
                    },
                )
                return

            for node_name, update in chunk.items():
                yield _sse("node_start", {"node": node_name, "elapsed": round(time.perf_counter() - t0, 1)})
                await asyncio.sleep(1.3 * slow)
                snapshot = graph.get_state(config)
                state_vals = dict(snapshot.values)
                checkpoint_id = snapshot.config.get("configurable", {}).get("checkpoint_id", "")

                if node_name == "policy_check" and not update.get("policy_ok", False):
                    yield _sse(
                        "policy_failed",
                        {
                            "node": "policy_check",
                            "thread_id": thread_id,
                            "checkpoint_id": checkpoint_id,
                            "elapsed": round(time.perf_counter() - t0, 1),
                            "state": state_vals,
                            "loop_to": "draft_reply",
                        },
                    )
                    await asyncio.sleep(1.8 * slow)
                else:
                    yield _sse(
                        "node_done",
                        {
                            "node": node_name,
                            "thread_id": thread_id,
                            "checkpoint_id": checkpoint_id,
                            "elapsed": round(time.perf_counter() - t0, 1),
                            "state": state_vals,
                        },
                    )
                    await asyncio.sleep(0.9 * slow)

    return StreamingResponse(event_gen(), media_type="text/event-stream")


@app.post("/api/resume/{thread_id}")
async def resume_graph(thread_id: str, body: ResumeRequest):
    """Resumes the real checkpointed LangGraph execution after a human clicks Approve."""
    config = {"configurable": {"thread_id": thread_id}}
    snapshot = graph.get_state(config)
    if not snapshot or not snapshot.next:
        raise HTTPException(status_code=404, detail="No paused checkpoint found for this thread_id.")

    t0 = time.perf_counter()
    final_state = graph.invoke(Command(resume={"approved": body.approved}), config=config)
    after_snapshot = graph.get_state(config)
    return {
        "ok": True,
        "thread_id": thread_id,
        "checkpoint_id": after_snapshot.config.get("configurable", {}).get("checkpoint_id", ""),
        "elapsed": round(time.perf_counter() - t0, 2),
        "state": dict(final_state),
    }
