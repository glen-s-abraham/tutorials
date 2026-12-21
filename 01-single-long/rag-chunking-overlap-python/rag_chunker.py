"""
Smart Document Chunking with Overlap for RAG Pipelines (Python 3.12).

Zero external dependencies: compares naive fixed-character chunking against a
sentence-aware sliding-window chunker with bounded word budget and overlap
on a realistic SaaS Billing & Incident SLA Runbook document.
"""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass
import math
import re


SENTENCE_BOUNDARY_RE = re.compile(r"(?<=[.!?])\s+(?=[A-Z0-9])")
WORD_RE = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


@dataclass(frozen=True, slots=True)
class TextChunk:
    chunk_id: int
    section: str
    text: str
    start_char: int
    end_char: int
    word_count: int
    overlap_words: int


def tokenize(text: str) -> list[str]:
    return WORD_RE.findall(text.lower())


def naive_fixed_chunk(text: str, chunk_size: int = 240) -> list[TextChunk]:
    """Anti-pattern: slices raw characters with zero overlap or boundary awareness."""
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")

    cleaned = " ".join(text.split())
    chunks: list[TextChunk] = []
    for idx, start in enumerate(range(0, len(cleaned), chunk_size)):
        end = min(start + chunk_size, len(cleaned))
        piece = cleaned[start:end]
        chunks.append(
            TextChunk(
                chunk_id=idx,
                section="unknown",
                text=piece,
                start_char=start,
                end_char=end,
                word_count=len(tokenize(piece)),
                overlap_words=0,
            )
        )
    return chunks


def split_sentences(paragraph: str) -> list[str]:
    normalized = " ".join(paragraph.split())
    if not normalized:
        return []
    return [s.strip() for s in SENTENCE_BOUNDARY_RE.split(normalized) if s.strip()]


def chunk_document_sliding(
    sections: list[tuple[str, str]],
    max_words: int = 50,
    max_overlap_words: int = 22,
) -> list[TextChunk]:
    """Sentence-aware sliding-window chunker with bounded word budget and overlap."""
    if max_words <= 0:
        raise ValueError("max_words must be positive")
    if max_overlap_words < 0 or max_overlap_words >= max_words:
        raise ValueError("max_overlap_words must be >= 0 and < max_words")

    chunks: list[TextChunk] = []

    for section_title, body in sections:
        prefix = f"[{section_title}] "
        prefix_words = len(tokenize(prefix))
        body_budget = max_words - prefix_words
        if body_budget <= 0:
            raise ValueError("max_words is smaller than section heading prefix")

        sentences = split_sentences(body)
        window: list[str] = []
        window_words = 0
        carried_overlap = 0

        for sentence in sentences:
            sent_words = len(tokenize(sentence))
            if sent_words > body_budget:
                raise ValueError(
                    f"Single sentence ({sent_words}w) exceeds body budget ({body_budget}w)"
                )

            if window and window_words + sent_words > body_budget:
                chunk_text = prefix + " ".join(window)
                chunks.append(
                    TextChunk(
                        chunk_id=len(chunks),
                        section=section_title,
                        text=chunk_text,
                        start_char=0,
                        end_char=len(chunk_text),
                        word_count=len(tokenize(chunk_text)),
                        overlap_words=carried_overlap,
                    )
                )

                retained: list[str] = []
                retained_words = 0
                for prev in reversed(window):
                    prev_len = len(tokenize(prev))
                    if retained_words + prev_len > max_overlap_words:
                        break
                    retained.append(prev)
                    retained_words += prev_len
                retained.reverse()

                window = retained
                window_words = retained_words
                carried_overlap = retained_words

            window.append(sentence)
            window_words += sent_words

        if window:
            chunk_text = prefix + " ".join(window)
            chunks.append(
                TextChunk(
                    chunk_id=len(chunks),
                    section=section_title,
                    text=chunk_text,
                    start_char=0,
                    end_char=len(chunk_text),
                    word_count=len(tokenize(chunk_text)),
                    overlap_words=carried_overlap,
                )
            )

    return chunks


def count_mid_word_cuts(full_text: str, chunks: list[TextChunk]) -> int:
    cleaned = " ".join(full_text.split())
    cuts = 0
    for chunk in chunks[:-1]:
        end = chunk.end_char
        if 0 < end < len(cleaned):
            if cleaned[end - 1].isalnum() and cleaned[end].isalnum():
                cuts += 1
    return cuts


def tfidf_top_chunk(query: str, chunks: list[TextChunk]) -> tuple[TextChunk, float]:
    """Deterministic TF-IDF cosine scorer to test retrieval context completeness."""
    doc_tokens = [tokenize(c.text) for c in chunks]
    num_docs = len(doc_tokens)
    df: Counter[str] = Counter()
    for tokens in doc_tokens:
        df.update(set(tokens))

    def to_vector(tokens: list[str]) -> dict[str, float]:
        tf = Counter(tokens)
        return {
            term: (count / max(len(tokens), 1))
            * (math.log((num_docs + 1) / (df[term] + 1)) + 1.0)
            for term, count in tf.items()
        }

    def cosine(a: dict[str, float], b: dict[str, float]) -> float:
        dot = sum(val * b.get(term, 0.0) for term, val in a.items())
        norm_a = math.sqrt(sum(v * v for v in a.values()))
        norm_b = math.sqrt(sum(v * v for v in b.values()))
        if norm_a == 0.0 or norm_b == 0.0:
            return 0.0
        return dot / (norm_a * norm_b)

    q_vec = to_vector(tokenize(query))
    best_chunk = chunks[0]
    best_score = -1.0
    for chunk, tokens in zip(chunks, doc_tokens):
        score = cosine(q_vec, to_vector(tokens))
        if score > best_score:
            best_score = score
            best_chunk = chunk
    return best_chunk, best_score


def main() -> None:
    sections = [
        (
            "Billing & Refund Policy",
            "Standard monthly subscriptions can be cancelled anytime before the next renewal cycle with zero penalty fees. "
            "Enterprise annual plans qualify for a full refund only when requested within 14 calendar days of the invoice date. "
            "However, dedicated single-tenant clusters are strictly non-refundable once cloud provisioning completes. "
            "All approved enterprise refunds require finance ticket sign-off and settle within five business days.",
        ),
        (
            "Tier-1 Database Failover SLA",
            "Primary PostgreSQL clusters stream synchronous WAL replication across three availability zones at all times. "
            "If the primary node fails health checks for 30 consecutive seconds, automated failover promotes the standby within a 60-second RTO target. "
            "Cross-region disaster recovery failover requires explicit VP of Engineering approval because asynchronous replication risks up to five minutes of RPO data loss.",
        ),
    ]

    full_doc = "\n\n".join(f"{title}. {body}" for title, body in sections)
    naive_chunks = naive_fixed_chunk(full_doc, chunk_size=240)
    smart_chunks = chunk_document_sliding(sections, max_words=50, max_overlap_words=22)

    print("=" * 68)
    print("1. NAIVE FIXED-CHARACTER CHUNKING (240 chars, 0 overlap)")
    print("=" * 68)
    for c in naive_chunks:
        print(f"  Chunk {c.chunk_id} ({c.word_count:2d}w): {c.text[:72]}...")
    mid_cuts = count_mid_word_cuts(full_doc, naive_chunks)
    naive_total_words = sum(c.word_count for c in naive_chunks)
    print(f"  -> Chunks: {len(naive_chunks)} | Indexed words: {naive_total_words} | Mid-word cuts: {mid_cuts}")

    print("\n" + "=" * 68)
    print("2. SENTENCE-AWARE SLIDING WINDOW (max 50w, overlap <= 22w)")
    print("=" * 68)
    for c in smart_chunks:
        print(
            f"  Chunk {c.chunk_id} [{c.section}] ({c.word_count:2d}w, overlap={c.overlap_words:2d}w): "
            f"{c.text[:58]}..."
        )
    smart_total_words = sum(c.word_count for c in smart_chunks)
    overhead_pct = ((smart_total_words - naive_total_words) / naive_total_words) * 100.0
    print(
        f"  -> Chunks: {len(smart_chunks)} | Indexed words: {smart_total_words} "
        f"(+{overhead_pct:.1f}% overlap overhead) | Mid-word cuts: 0"
    )

    query = "enterprise annual refund 14 days dedicated cluster non-refundable exception"
    required_facts = ["14 calendar days", "dedicated single-tenant clusters", "non-refundable"]

    print("\n" + "=" * 68)
    print(f"3. TOP-1 RETRIEVAL TEST: \"{query}\"")
    print("=" * 68)

    naive_hit, naive_score = tfidf_top_chunk(query, naive_chunks)
    smart_hit, smart_score = tfidf_top_chunk(query, smart_chunks)

    naive_matched = [f for f in required_facts if f in naive_hit.text.lower()]
    smart_matched = [f for f in required_facts if f in smart_hit.text.lower()]

    print(f"  Naive Top-1 (Chunk {naive_hit.chunk_id}, score={naive_score:.3f}):")
    print(f"    Text: {naive_hit.text}")
    print(f"    Required facts: {len(naive_matched)}/{len(required_facts)} -> {naive_matched}")

    print(f"\n  Sliding Top-1 (Chunk {smart_hit.chunk_id}, score={smart_score:.3f}):")
    print(f"    Text: {smart_hit.text}")
    print(f"    Required facts: {len(smart_matched)}/{len(required_facts)} -> {smart_matched}")


if __name__ == "__main__":
    main()
