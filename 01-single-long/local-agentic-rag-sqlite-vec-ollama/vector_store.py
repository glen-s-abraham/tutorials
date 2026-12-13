import json
import math
import os
import re
import sqlite3
import struct
import urllib.request

VECTOR_DIM = 64


def _serialize_f32(vec: list[float]) -> bytes:
    return struct.pack(f"{len(vec)}f", *vec)


def _ollama_embed(text: str) -> list[float] | None:
    url = os.environ.get("OLLAMA_URL", "").strip()
    if not url:
        return None
    model = os.environ.get("OLLAMA_EMBED_MODEL", "nomic-embed-text").strip()
    payload = json.dumps({"model": model, "input": text}).encode("utf-8")
    req = urllib.request.Request(
        f"{url.rstrip('/')}/api/embed",
        data=payload,
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            embs = data.get("embeddings") or []
            if embs and isinstance(embs[0], list):
                return [float(x) for x in embs[0]]
    except Exception:
        return None
    return None


def _local_feature_embed(text: str, dim: int = VECTOR_DIM) -> list[float]:
    """Deterministic normalized bag-of-tokens embedding for zero-download local Docker tests."""
    tokens = re.findall(r"[a-z0-9]+", (text or "").lower())
    vec = [0.0] * dim
    for tok in tokens:
        # Stable deterministic bucket hash (independent of PYTHONHASHSEED)
        h = 2166136261
        for ch in tok.encode("utf-8"):
            h = ((h ^ ch) * 16777619) & 0xFFFFFFFF
        vec[h % dim] += 1.0
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]


def embed_text(text: str) -> list[float]:
    live = _ollama_embed(text)
    if live:
        return live
    return _local_feature_embed(text, VECTOR_DIM)


def load_policy_chunks(path: str) -> list[dict]:
    with open(path, "r", encoding="utf-8") as fh:
        raw = fh.read().strip()
    chunks = []
    for block in re.split(r"\n\s*\n", raw):
        lines = [ln.strip() for ln in block.strip().splitlines() if ln.strip()]
        if len(lines) >= 2 and lines[0].startswith("[") and lines[0].endswith("]"):
            section = lines[0][1:-1]
            body = " ".join(lines[1:])
            chunks.append({"section": section, "text": body})
    return chunks


class LocalSqliteVecStore:
    """Single-file local vector store backed by sqlite-vec (with pure-Python fallback if offline)."""

    def __init__(self, chunks: list[dict]):
        self.chunks = chunks
        self.embeddings = [embed_text(f"{c['section']} {c['text']}") for c in chunks]
        self.dim = len(self.embeddings[0]) if self.embeddings else VECTOR_DIM
        self.backend = "python-cosine-fallback"
        self.conn = None

        try:
            import sqlite_vec

            conn = sqlite3.connect(":memory:")
            conn.enable_load_extension(True)
            sqlite_vec.load(conn)
            conn.enable_load_extension(False)
            conn.execute(
                f"CREATE VIRTUAL TABLE policy_vecs USING vec0(embedding float[{self.dim}] distance_metric=cosine)"
            )
            for idx, vec in enumerate(self.embeddings, start=1):
                conn.execute(
                    "INSERT INTO policy_vecs(rowid, embedding) VALUES (?, ?)",
                    (idx, _serialize_f32(vec)),
                )
            conn.commit()
            self.conn = conn
            self.backend = f"sqlite-vec ({sqlite_vec.__version__})"
        except Exception:
            self.conn = None

    def search(self, query: str, top_k: int = 1) -> list[dict]:
        q_vec = embed_text(query)
        if self.conn is not None:
            rows = self.conn.execute(
                "SELECT rowid, distance FROM policy_vecs WHERE embedding MATCH ? AND k = ? ORDER BY distance",
                (_serialize_f32(q_vec), top_k),
            ).fetchall()
            results = []
            for rowid, dist in rows:
                chunk = dict(self.chunks[rowid - 1])
                chunk["score"] = round(max(0.0, 1.0 - float(dist)), 3)
                results.append(chunk)
            return results

        scored = []
        for chunk, vec in zip(self.chunks, self.embeddings):
            sim = sum(a * b for a, b in zip(q_vec, vec))
            item = dict(chunk)
            item["score"] = round(float(sim), 3)
            scored.append(item)
        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:top_k]
