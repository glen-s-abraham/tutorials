# Smart Document Chunking with Overlap for RAG Pipelines (Python 3.12)

Companion code for **Code with Glen (@CodewithGlen)**:
> *Fixed vs. Sliding Chunking: Why RAG Retrieval Breaks (Python)*

## What This Demonstrates
1. **Naive Fixed-Character Chunking (`naive_fixed_chunk`)** — slices raw text every 240 characters with zero overlap, breaking words mid-token and splitting policy rules from their exception clauses.
2. **Sentence-Aware Sliding-Window Chunking (`chunk_document_sliding`)** — preserves section headings, respects sentence boundaries via regex lookbehind, uses immutable `@dataclass(frozen=True, slots=True)` chunks, and carries trailing sentences across chunk boundaries up to an `overlap_words` budget.
3. **Deterministic Top-1 Retrieval & Overhead Measurement** — uses a zero-dependency TF-IDF cosine scorer to compare context completeness (`required_facts` present in the top-1 chunk) alongside the exact index word overhead introduced by overlap.

## Run Locally (Python 3.12+, Zero Dependencies)
```bash
chmod +x run.sh
./run.sh
```
