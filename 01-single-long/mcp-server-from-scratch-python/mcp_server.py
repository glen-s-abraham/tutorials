import json
import sys

PROTOCOL_VERSION = "2026-07-28"
SUPPORTED_VERSIONS = [PROTOCOL_VERSION]
META_VERSION_KEY = "io.modelcontextprotocol/protocolVersion"

SERVICES = {
    "payments-api": {"status": "healthy", "p95_ms": 42, "error_rate": "0.02%"},
    "auth-gateway": {"status": "degraded", "p95_ms": 318, "error_rate": "1.85%"},
    "search-indexer": {"status": "healthy", "p95_ms": 67, "error_rate": "0.00%"},
}

INCIDENT_LOGS = [
    {"id": "INC-401", "service": "auth-gateway", "msg": "JWT key cache miss spike"},
    {"id": "INC-402", "service": "payments-api", "msg": "Stripe webhook retry succeeded"},
    {"id": "INC-403", "service": "auth-gateway", "msg": "Redis pool timeout on login"},
]

TOOLS = [
    {
        "name": "check_service_health",
        "title": "Check Service Health",
        "description": "Return current latency and error rate for a backend service.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "service": {
                    "type": "string",
                    "description": "Service name (e.g., payments-api)",
                }
            },
            "required": ["service"],
        },
        "annotations": {"readOnlyHint": True, "idempotentHint": True},
    },
    {
        "name": "search_incident_logs",
        "title": "Search Incident Logs",
        "description": "Filter recent production incident logs by keyword.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "keyword": {
                    "type": "string",
                    "description": "Case-insensitive search term",
                }
            },
            "required": ["keyword"],
        },
        "annotations": {"readOnlyHint": True, "idempotentHint": True},
    },
]


def log_stderr(message: str) -> None:
    """MCP stdio rule: NEVER print logs to stdout; use stderr only."""
    sys.stderr.write(f"[ops-mcp] {message}\n")
    sys.stderr.flush()


def jsonrpc_result(req_id, result: dict) -> dict:
    return {"jsonrpc": "2.0", "id": req_id, "result": result}


def jsonrpc_error(req_id, code: int, message: str, data=None) -> dict:
    err = {"code": code, "message": message}
    if data is not None:
        err["data"] = data
    return {"jsonrpc": "2.0", "id": req_id, "error": err}


def tool_response(text: str, is_error: bool = False) -> dict:
    return {
        "resultType": "complete",
        "content": [{"type": "text", "text": text}],
        "isError": is_error,
    }


def execute_tool(name: str, args: dict):
    if name == "check_service_health":
        service = str(args.get("service", "")).strip()
        if service not in SERVICES:
            valid = ", ".join(sorted(SERVICES.keys()))
            return tool_response(
                f"Unknown service '{service}'. Valid services: {valid}.",
                is_error=True,
            )
        info = SERVICES[service]
        summary = (
            f"{service}: status={info['status']}, "
            f"p95={info['p95_ms']}ms, error_rate={info['error_rate']}"
        )
        return tool_response(summary, is_error=False)

    if name == "search_incident_logs":
        keyword = str(args.get("keyword", "")).strip().lower()
        if not keyword:
            return tool_response("Missing required 'keyword' argument.", is_error=True)
        hits = [
            f"{row['id']} [{row['service']}] {row['msg']}"
            for row in INCIDENT_LOGS
            if keyword in row["msg"].lower() or keyword in row["service"].lower()
        ]
        body = "\n".join(hits) if hits else f"No incidents matching '{keyword}'."
        return tool_response(body, is_error=False)

    return None


def handle_request(request: dict):
    req_id = request.get("id")
    method = request.get("method")
    params = request.get("params") or {}

    if request.get("jsonrpc") != "2.0" or not isinstance(method, str):
        return jsonrpc_error(req_id, -32600, "Invalid Request")

    # Notifications omit "id" and receive no JSON-RPC response
    if req_id is None:
        log_stderr(f"Received notification: {method}")
        return None

    meta = params.get("_meta") or {}
    requested_version = meta.get(META_VERSION_KEY, PROTOCOL_VERSION)
    if requested_version not in SUPPORTED_VERSIONS:
        return jsonrpc_error(
            req_id,
            -32022,
            "Unsupported protocol version",
            {"supported": SUPPORTED_VERSIONS, "requested": requested_version},
        )

    if method == "server/discover":
        return jsonrpc_result(
            req_id,
            {
                "resultType": "complete",
                "supportedVersions": SUPPORTED_VERSIONS,
                "capabilities": {"tools": {"listChanged": False}},
                "_meta": {
                    "io.modelcontextprotocol/serverInfo": {
                        "name": "ops-inspector-mcp",
                        "version": "1.0.0",
                    }
                },
            },
        )

    if method == "tools/list":
        return jsonrpc_result(req_id, {"resultType": "complete", "tools": TOOLS})

    if method == "tools/call":
        tool_name = params.get("name")
        arguments = params.get("arguments")
        if not isinstance(tool_name, str) or not isinstance(arguments, dict):
            return jsonrpc_error(req_id, -32602, "Invalid tool call params")
        result = execute_tool(tool_name, arguments)
        if result is None:
            return jsonrpc_error(req_id, -32602, f"Unknown tool: {tool_name}")
        return jsonrpc_result(req_id, result)

    return jsonrpc_error(req_id, -32601, f"Method not found: {method}")


def main() -> None:
    log_stderr(f"Server started (MCP {PROTOCOL_VERSION}, stdio transport)")
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            request = json.loads(line)
        except json.JSONDecodeError as exc:
            response = jsonrpc_error(None, -32700, f"Parse error: {exc.msg}")
        else:
            log_stderr(f"Handling method={request.get('method')} id={request.get('id')}")
            response = handle_request(request)

        if response is not None:
            # Single-line newline-delimited JSON-RPC frame (no embedded newlines)
            sys.stdout.write(json.dumps(response, separators=(",", ":")) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
