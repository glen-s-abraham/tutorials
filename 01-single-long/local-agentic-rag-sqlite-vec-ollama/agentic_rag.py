from ollama_client import ollama_json, ollama_text

MAX_RETRIES = 2

GRADE_SCHEMA = {
    "type": "object",
    "properties": {
        "relevant": {"type": "boolean"},
        "reason": {"type": "string"},
    },
    "required": ["relevant", "reason"],
}


def grade_chunks(question: str, chunks: list[dict]) -> dict:
    context = "\n\n".join(f"{c['section']}: {c['text']}" for c in chunks)
    prompt = (
        f"Question: {question}\n\nRetrieved chunks:\n{context}\n\n"
        "Do these chunks explicitly answer the exact question (including any scope or exceptions)? "
        "Return JSON with boolean 'relevant' and a concise 'reason'."
    )
    return ollama_json(prompt, schema=GRADE_SCHEMA, mode="grade")


def rewrite_query(question: str, failed_chunks: list[dict], reason: str) -> str:
    missed = ", ".join(c["section"] for c in failed_chunks)
    prompt = (
        f"Original question: {question}\n"
        f"Missed sections: {missed}\nGrader note: {reason}\n"
        "Rewrite a sharper 6-10 word retrieval query targeting the exact policy exception."
    )
    return ollama_text(prompt, mode="rewrite").strip().strip('"')


def run_agentic_rag(store, question: str, max_retries: int = MAX_RETRIES) -> dict:
    query = question
    trace = []
    for attempt in range(1, max_retries + 1):
        chunks = store.search(query, top_k=1)
        grade = grade_chunks(question, chunks)
        trace.append({"attempt": attempt, "query": query, "chunks": chunks, "grade": grade})
        if grade.get("relevant"):
            answer = ollama_text(f"Answer with exact citation.\nQ: {question}\nContext: {chunks[0]['text']}", mode="answer_verified")
            return {"verified": True, "answer": answer, "citation": chunks[0]["section"], "trace": trace}
        if attempt < max_retries:
            query = rewrite_query(question, chunks, grade.get("reason", ""))
    return {"verified": False, "answer": "Not found in your documents.", "citation": None, "trace": trace}
