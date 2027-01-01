"""Executable SSRF attack-and-defense demo running 100% locally in Python 3.12."""

from __future__ import annotations

import argparse
import http.client
import json
import socket
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

from naive_fetch import naive_fetch
from safe_fetch import SSRFBlockedError, safe_fetch

SIMULATED_SECRET = json.dumps(
    {
        "role": "agent-prod-reader",
        "token": "DEMO_TEMP_TOKEN_9f3c2a1b",
        "warning": "Internal metadata endpoint should never be reachable from AI tools",
    }
)


def start_local_servers() -> tuple[HTTPServer, HTTPServer, int, int]:
    """Start a mock internal metadata service and a mock 302 redirector on 127.0.0.1."""

    class MetadataHandler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            if self.path == "/latest/meta-data/iam-token":
                payload = SIMULATED_SECRET.encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
                return
            self.send_response(404)
            self.end_headers()

        def log_message(self, format: str, *args: object) -> None:
            return

    meta_server = HTTPServer(("127.0.0.1", 0), MetadataHandler)
    meta_port = meta_server.server_address[1]

    class RedirectorHandler(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            if self.path == "/docs-redirect":
                self.send_response(302)
                self.send_header(
                    "Location", f"http://127.0.0.1:{meta_port}/latest/meta-data/iam-token"
                )
                self.end_headers()
                return
            payload = b'{"status":"ok","source":"public-docs-api"}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def log_message(self, format: str, *args: object) -> None:
            return

    pub_server = HTTPServer(("127.0.0.1", 0), RedirectorHandler)
    pub_port = pub_server.server_address[1]

    threading.Thread(target=meta_server.serve_forever, daemon=True).start()
    threading.Thread(target=pub_server.serve_forever, daemon=True).start()
    return meta_server, pub_server, meta_port, pub_port


def run_naive_demo(meta_port: int, pub_port: int) -> None:
    print("=== NAIVE FETCHER (STRING BLOCKLIST) ===")

    # 1. Direct string check blocks literal 127.0.0.1
    direct_url = f"http://127.0.0.1:{meta_port}/latest/meta-data/iam-token"
    try:
        naive_fetch(direct_url)
    except ValueError as exc:
        print(f"[BLOCKED] Direct loopback: {exc}")

    # 2. Bypass #1: Decimal IP encoding (2130706433 == 127.0.0.1)
    decimal_url = f"http://2130706433:{meta_port}/latest/meta-data/iam-token"
    leaked_dec = naive_fetch(decimal_url)
    print(f"[LEAKED!] Decimal IP bypass (2130706433) -> {leaked_dec}")

    # 3. Bypass #2: HTTP 302 redirect from an allowed host -> 127.0.0.1
    redirect_url = f"http://2130706433:{pub_port}/docs-redirect"
    leaked_redir = naive_fetch(redirect_url)
    print(f"[LEAKED!] 302 redirect bypass -> {leaked_redir}")


def run_safe_demo(meta_port: int, pub_port: int) -> None:
    print("=== SAFE FETCHER (IP PINNING + HOP VALIDATION) ===")

    # Simulated DNS table (no outbound internet required inside Docker --network none)
    rebind_calls = {"count": 0}

    def demo_resolver(host: str, port: int, type: int = 0) -> list:
        if host == "public-docs.example":
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]
        if host == "rebind-trap.example":
            rebind_calls["count"] += 1
            ip = "93.184.216.34" if rebind_calls["count"] == 1 else "169.254.169.254"
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (ip, port))]
        if host == "2130706433":
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", port))]
        return socket.getaddrinfo(host, port, type=type)

    # Local transport bridge for the verified public IP (93.184.216.34 -> local mock public server)
    def demo_connector(
        scheme: str, pinned_ip: str, hostname: str, port: int, timeout: float
    ) -> http.client.HTTPConnection:
        if pinned_ip == "93.184.216.34":
            return http.client.HTTPConnection("127.0.0.1", port=pub_port, timeout=timeout)
        return http.client.HTTPConnection(pinned_ip, port=port, timeout=timeout)

    attack_cases = [
        ("Cloud IMDSv1 (169.254.169.254)", "http://169.254.169.254/latest/meta-data/"),
        ("IPv4-mapped IPv6 loopback", f"http://[::ffff:127.0.0.1]:{meta_port}/latest/meta-data/iam-token"),
        ("Decimal IP (2130706433)", f"http://2130706433:{meta_port}/latest/meta-data/iam-token"),
        ("Local file:// scheme", "file:///etc/hostname"),
        ("302 redirect -> 127.0.0.1", f"http://public-docs.example:{pub_port}/docs-redirect"),
        ("Non-standard internal port", "http://public-docs.example:6379/"),
    ]

    for label, target in attack_cases:
        try:
            safe_fetch(
                target,
                allowed_ports=(80, 443, meta_port, pub_port),
                resolver=demo_resolver,
                connector=demo_connector,
            )
            raise AssertionError(f"Expected SSRFBlockedError for {label}")
        except SSRFBlockedError as exc:
            print(f"[BLOCKED] {label:<28} -> {exc}")

    # Clean public request succeeds with pinned IP (and only 1 DNS lookup -> blocks DNS rebinding!)
    res = safe_fetch(
        f"http://rebind-trap.example:{pub_port}/api/v1/guide",
        allowed_ports=(80, 443, pub_port),
        resolver=demo_resolver,
        connector=demo_connector,
    )
    print(
        f"[ALLOWED] Verified public target       -> HTTP {res.status} | pinned_ip={res.pinned_ip} | dns_lookups={rebind_calls['count']} | body={res.body.decode()}"
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=("naive", "safe", "all"), default="all")
    args = parser.parse_args()

    meta_server, pub_server, meta_port, pub_port = start_local_servers()
    try:
        if args.mode in ("naive", "all"):
            run_naive_demo(meta_port, pub_port)
        if args.mode in ("safe", "all"):
            run_safe_demo(meta_port, pub_port)
    finally:
        meta_server.shutdown()
        meta_server.server_close()
        pub_server.shutdown()
        pub_server.server_close()


if __name__ == "__main__":
    main()
