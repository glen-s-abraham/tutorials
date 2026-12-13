FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY agentic_rag.py vector_store.py ollama_client.py demo_cli.py sample_policy.txt ./
CMD ["python3", "demo_cli.py", "--mode=both"]
