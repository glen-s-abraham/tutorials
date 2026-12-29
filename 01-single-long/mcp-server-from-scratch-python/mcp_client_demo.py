import json
import subprocess
import sys

PROTOCOL_VERSION = "2026-07-28"


def build_meta(version: str = PROTOCOL_VERSION) -> dict:
    return {
        "io.modelcontextprotocol/protocolVersion": version,
        "io.modelcontextprotocol/clientInfo": {
            "name": "verify-client",
            "version": "1.0.0",
        },
        "io.modelcontextprotocol/clientCapabilities": {},
    }


def send_rpc(proc, req_id, method: str, params: dict) -> dict:
    frame = {"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}
    proc.stdin.write(json.dumps(frame, separators=(",", ":")) + "\n")
    proc.stdin.flush()
    raw_reply = proc.stdout.readline()
    if not raw_reply:
        raise RuntimeError(f"Server closed stdout before replying to {method}")
    return json.loads(raw_reply)


def main() -> None:
    print("=== Pure Python MCP Server Verification (2026-07-28 stdio) ===\n")
    proc = subprocess.Popen(
        [sys.executable, "mcp_server.py"],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
    )

    try:
        # 1. server/discover
        res1 = send_rpc(proc, 1, "server/discover", {"_meta": build_meta()})
        versions = res1["result"]["supportedVersions"]
        srv_name = res1["result"]["_meta"]["io.modelcontextprotocol/serverInfo"]["name"]
        assert versions == [PROTOCOL_VERSION]
        print(f"[PASS] 1. server/discover   -> {srv_name} (versions={versions})")

        # 2. tools/list
        res2 = send_rpc(proc, 2, "tools/list", {"_meta": build_meta()})
        tool_names = [t["name"] for t in res2["result"]["tools"]]
        assert tool_names == ["check_service_health", "search_incident_logs"]
        print(f"[PASS] 2. tools/list        -> {len(tool_names)} tools: {', '.join(tool_names)}")

        # 3. Valid tools/call
        res3 = send_rpc(
            proc,
            3,
            "tools/call",
            {
                "_meta": build_meta(),
                "name": "check_service_health",
                "arguments": {"service": "auth-gateway"},
            },
        )
        assert res3["result"]["isError"] is False
        text3 = res3["result"]["content"][0]["text"]
        print(f"[PASS] 3. tools/call valid  -> {text3}")

        # 4. Tool execution error (isError: true so LLM can self-correct)
        res4 = send_rpc(
            proc,
            4,
            "tools/call",
            {
                "_meta": build_meta(),
                "name": "check_service_health",
                "arguments": {"service": "billing-db"},
            },
        )
        assert res4["result"]["isError"] is True
        text4 = res4["result"]["content"][0]["text"]
        print(f"[TOOL] 4. invalid service   -> isError=True ({text4})")

        # 5. Protocol error: unknown tool (-32602)
        res5 = send_rpc(
            proc,
            5,
            "tools/call",
            {
                "_meta": build_meta(),
                "name": "drop_database",
                "arguments": {},
            },
        )
        assert res5["error"]["code"] == -32602
        print(f"[ERR ] 5. unknown tool      -> JSON-RPC {res5['error']['code']} ({res5['error']['message']})")

        # 6. Unsupported protocol version (-32022)
        res6 = send_rpc(
            proc,
            6,
            "tools/list",
            {"_meta": build_meta(version="1900-01-01")},
        )
        assert res6["error"]["code"] == -32022
        print(
            f"[ERR ] 6. version mismatch  -> JSON-RPC {res6['error']['code']} "
            f"(supported={res6['error']['data']['supported']})"
        )
    finally:
        proc.stdin.close()
        stderr_output = proc.stderr.read().strip().splitlines()
        proc.wait(timeout=5)

    assert len(stderr_output) >= 6
    print(f"\n[SAFE] stderr isolated      -> {len(stderr_output)} log lines stayed off stdout")
    print("All 6 MCP stdio protocol scenarios verified cleanly.")


if __name__ == "__main__":
    main()
