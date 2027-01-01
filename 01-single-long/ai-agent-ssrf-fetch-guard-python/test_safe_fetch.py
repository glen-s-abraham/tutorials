"""Unit tests for SSRF-safe URL fetcher (Python 3.12 stdlib unittest)."""

import http.client
import socket
import unittest

from demo import start_local_servers
from safe_fetch import (
    SSRFBlockedError,
    parse_and_validate_url,
    resolve_and_pin_ip,
    safe_fetch,
    validate_ip,
)


class TestSafeFetch(unittest.TestCase):
    def test_blocks_private_loopback_and_link_local_ips(self) -> None:
        blocked = [
            "127.0.0.1",
            "::1",
            "::ffff:127.0.0.1",
            "169.254.169.254",
            "::ffff:169.254.169.254",
            "10.0.0.12",
            "172.16.4.8",
            "192.168.1.50",
            "0.0.0.0",
            "224.0.0.1",
        ]
        for addr in blocked:
            with self.subTest(addr=addr):
                with self.assertRaises(SSRFBlockedError):
                    validate_ip(addr)

    def test_allows_global_public_ip(self) -> None:
        self.assertEqual(str(validate_ip("93.184.216.34")), "93.184.216.34")
        self.assertEqual(str(validate_ip("2606:2800:220:1:248:1893:25c8:1946")), "2606:2800:220:1:248:1893:25c8:1946")

    def test_blocks_non_http_schemes_and_credentials(self) -> None:
        for bad_url in (
            "file:///etc/passwd",
            "gopher://127.0.0.1:6379/_INFO",
            "https://admin:secret@public-docs.example/",
            "http://public-docs.example:6379/",
        ):
            with self.subTest(bad_url=bad_url):
                with self.assertRaises(SSRFBlockedError):
                    parse_and_validate_url(bad_url)

    def test_blocks_mixed_dns_record_containing_private_ip(self) -> None:
        def dual_resolver(host: str, port: int, type: int = 0) -> list:
            return [
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port)),
                (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("10.0.1.9", port)),
            ]

        with self.assertRaises(SSRFBlockedError):
            resolve_and_pin_ip("dual-homed.example", 443, resolver=dual_resolver)

    def test_blocks_redirect_into_internal_metadata_service(self) -> None:
        meta_server, pub_server, meta_port, pub_port = start_local_servers()
        try:
            def resolver(host: str, port: int, type: int = 0) -> list:
                if host == "public-docs.example":
                    return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]
                return socket.getaddrinfo(host, port, type=type)

            def connector(scheme: str, pinned_ip: str, hostname: str, port: int, timeout: float) -> http.client.HTTPConnection:
                if pinned_ip == "93.184.216.34":
                    return http.client.HTTPConnection("127.0.0.1", port=pub_port, timeout=timeout)
                return http.client.HTTPConnection(pinned_ip, port=port, timeout=timeout)

            with self.assertRaises(SSRFBlockedError):
                safe_fetch(
                    f"http://public-docs.example:{pub_port}/docs-redirect",
                    allowed_ports=(80, 443, meta_port, pub_port),
                    resolver=resolver,
                    connector=connector,
                )

            ok = safe_fetch(
                f"http://public-docs.example:{pub_port}/api/v1/guide",
                allowed_ports=(80, 443, pub_port),
                resolver=resolver,
                connector=connector,
            )
            self.assertEqual(ok.status, 200)
            self.assertEqual(ok.pinned_ip, "93.184.216.34")
            self.assertIn(b"public-docs-api", ok.body)
        finally:
            meta_server.shutdown()
            meta_server.server_close()
            pub_server.shutdown()
            pub_server.server_close()


if __name__ == "__main__":
    unittest.main()
