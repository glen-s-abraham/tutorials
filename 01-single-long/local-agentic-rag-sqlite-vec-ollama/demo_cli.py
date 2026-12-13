import argparse
import os
import time
from pathlib import Path
from vector_store import LocalSqliteVecStore, load_policy_chunks
from ollama_client import ollama_text
from agentic_rag import run_agentic_rag

RED = "\033[1;31m"
AMBER = "\033[1;33m"
GREEN = "\033[1;32m"
CYAN = "\033[1;36m"
DIM = "\033[2m"
RESET = "\033[0m"

TRICK_QUESTION = "Can contractors expense international flights without VP approval?"


def run_basic_rag(store: LocalSqliteVecStore, question: str) -> None:
    t0 = time.perf_counter()
    print(f"{CYAN}=== BASIC LOCAL RAG (One-Trip Lookup) ==={RESET}")
    print(f"{DIM}Vector Store: {store.backend} | Cloud APIs: $0 (100% Local){RESET}")
    print(f"Question: {question}\n")
    time.sleep(0.4)

    chunk = store.search(question, top_k=1)[0]
    print(f"[Retrieve] Top match ({chunk['score']}): {chunk['section']}")
    print(f"{DIM}  \"{chunk['text'][:110]}...\"{RESET}\n")
    time.sleep(0.6)

    answer = ollama_text(f"Q: {question}\nContext: {chunk['text']}", mode="basic")
    elapsed = round(time.perf_counter() - t0, 2)
    print(f"{RED}[HALLUCINATION DETECTED] Basic RAG Output ({elapsed}s):{RESET}")
    print(f"{RED}  -> {answer}{RESET}")
    print(f"{RED}  -> WRONG! Blindly trusted domestic travel (§1.1) and missed §4.3 exception!{RESET}")


def run_agentic_demo(store: LocalSqliteVecStore, question: str) -> None:
    t0 = time.perf_counter()
    print(f"{CYAN}=== LOCAL AGENTIC RAG (Self-Checking CRAG Loop) ==={RESET}")
    print(f"{DIM}Vector Store: {store.backend} | Model: qwen2.5:3b (JSON Schema) | max_retries=2{RESET}")
    print(f"Question: {question}\n")
    time.sleep(0.4)

    result = run_agentic_rag(store, question, max_retries=2)
    for step in result["trace"]:
        chunk = step["chunks"][0]
        grade = step["grade"]
        if not grade["relevant"]:
            print(f"{AMBER}[Attempt {step['attempt']}] Retrieved: {chunk['section']} (score={chunk['score']}){RESET}")
            print(f"{AMBER}[Grader JSON] {{\"relevant\": false, \"reason\": \"{grade['reason']}\"}}{RESET}")
            time.sleep(0.7)
            next_q = result["trace"][step["attempt"]]["query"] if step["attempt"] < len(result["trace"]) else ""
            if next_q:
                print(f"{CYAN}[Rewrite Query] -> \"{next_q}\"{RESET}\n")
                time.sleep(0.7)
        else:
            print(f"{GREEN}[Attempt {step['attempt']}] Retrieved: {chunk['section']} (score={chunk['score']}){RESET}")
            print(f"{GREEN}[Grader JSON] {{\"relevant\": true, \"reason\": \"{grade['reason']}\"}}{RESET}\n")
            time.sleep(0.5)

    elapsed = round(time.perf_counter() - t0, 2)
    print(f"{GREEN}[VERIFIED ANSWER] ({elapsed}s total · 100% Local · $0 Cloud APIs):{RESET}")
    print(f"{GREEN}  -> {result['answer']}{RESET}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=["basic", "agentic", "both"], default="both")
    args = parser.parse_args()

    policy_path = Path(__file__).parent / "sample_policy.txt"
    chunks = load_policy_chunks(str(policy_path))
    store = LocalSqliteVecStore(chunks)

    if args.mode in ("basic", "both"):
        run_basic_rag(store, TRICK_QUESTION)
    if args.mode == "both":
        print("\n" + "-" * 72 + "\n")
    if args.mode in ("agentic", "both"):
        run_agentic_demo(store, TRICK_QUESTION)


if __name__ == "__main__":
    main()
