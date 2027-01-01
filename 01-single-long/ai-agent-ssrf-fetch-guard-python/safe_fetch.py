"""Zero-dependency SSRF-safe URL fetcher for AI agent tools (Python 3.12+)."""

from __future__ import annotations

import http.client
import ipaddress
import socket
import ssl
from dataclasses import dataclass
from typing import Callable, Iterable
from urllib.parse import urljoin, urlparse

ALLOWED_SCHEMES = frozenset({"http", "https"})
DEFAULT_ALLOWED_PORTS = frozenset({80, 443})
REDIRECT_STATUSES = frozenset({301, 302, 303, 307, 308})


class SSRFBlockedError(ValueError):
    """Raised when a URL, resolved IP, or redirect hop violates SSRF policy."""


@dataclass(frozen=True)
class FetchResult:
    status: int
    final_url: str
    pinned_ip: str
    body: bytes
    redirects: int


def validate_ip(raw_ip: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address:
    """Parse an IP and reject loopback, private, link-local, or mapped internal space."""
    parsed = ipaddress.ip_address(raw_ip)
    if isinstance(parsed, ipaddress.IPv6Address) and parsed.ipv4_mapped is not None:
        parsed = parsed.ipv4_mapped

    if (
        not parsed.is_global
        or parsed.is_private
        or parsed.is_loopback
        or parsed.is_link_local
        or parsed.is_multicast
        or parsed.is_reserved
        or parsed.is_unspecified
    ):
        raise SSRFBlockedError(f"Blocked non-public IP address: {parsed}")

    return parsed


def resolve_and_pin_ip(
    hostname: str,
    port: int,
    resolver: Callable[..., list] = socket.getaddrinfo,
) -> str:
    """Resolve every DNS record, validate all IPs, and return one pinned IP."""
    try:
        records = resolver(hostname, port, type=socket.SOCK_STREAM)
    except OSError as exc:
        raise SSRFBlockedError(f"DNS resolution failed for {hostname}: {exc}") from exc

    if not records:
        raise SSRFBlockedError(f"No IP records returned for {hostname}")

    validated: list[str] = []
    for _family, _socktype, _proto, _canonname, sockaddr in records:
        ip_obj = validate_ip(sockaddr[0])
        validated.append(str(ip_obj))

    return validated[0]


def parse_and_validate_url(
    url: str,
    allowed_ports: Iterable[int] = DEFAULT_ALLOWED_PORTS,
) -> tuple[str, str, int, str]:
    """Validate scheme, credentials, hostname, and port before any network call."""
    parsed = urlparse(url)
    scheme = parsed.scheme.lower()
    if scheme not in ALLOWED_SCHEMES:
        raise SSRFBlockedError(f"Blocked scheme '{scheme}': only http/https allowed")

    if parsed.username or parsed.password:
        raise SSRFBlockedError("Blocked embedded URL credentials")

    hostname = parsed.hostname
    if not hostname:
        raise SSRFBlockedError("Missing hostname in URL")

    port = parsed.port or (443 if scheme == "https" else 80)
    if port not in set(allowed_ports):
        raise SSRFBlockedError(f"Blocked port {port}: outside allowlist")

    path = parsed.path or "/"
    if parsed.query:
        path = f"{path}?{parsed.query}"

    return scheme, hostname, port, path


class PinnedHTTPSConnection(http.client.HTTPSConnection):
    """Connect to a validated IP while verifying TLS SNI/certificate against hostname."""

    def __init__(self, hostname: str, pinned_ip: str, port: int, timeout: float) -> None:
        super().__init__(hostname, port=port, timeout=timeout, context=ssl.create_default_context())
        self._pinned_ip = pinned_ip

    def connect(self) -> None:
        raw_sock = socket.create_connection((self._pinned_ip, self.port), self.timeout)
        self.sock = self._context.wrap_socket(raw_sock, server_hostname=self.host)


def _open_pinned_connection(
    scheme: str,
    pinned_ip: str,
    hostname: str,
    port: int,
    timeout: float,
) -> http.client.HTTPConnection:
    """Connect directly to the validated IP so DNS rebinding cannot swap targets."""
    if scheme == "https":
        return PinnedHTTPSConnection(hostname, pinned_ip, port=port, timeout=timeout)
    return http.client.HTTPConnection(pinned_ip, port=port, timeout=timeout)


def safe_fetch(
    url: str,
    *,
    timeout: float = 5.0,
    max_redirects: int = 3,
    max_bytes: int = 65_536,
    allowed_ports: Iterable[int] = DEFAULT_ALLOWED_PORTS,
    resolver: Callable[..., list] = socket.getaddrinfo,
    connector: Callable[..., http.client.HTTPConnection] = _open_pinned_connection,
) -> FetchResult:
    """Fetch an external URL safely with IP pinning, manual redirects, and byte cap."""
    current_url = url

    for hop in range(max_redirects + 1):
        scheme, hostname, port, path = parse_and_validate_url(current_url, allowed_ports)
        pinned_ip = resolve_and_pin_ip(hostname, port, resolver=resolver)

        conn = connector(scheme, pinned_ip, hostname, port, timeout)
        try:
            conn.request(
                "GET",
                path,
                headers={
                    "Host": f"{hostname}:{port}" if port not in (80, 443) else hostname,
                    "User-Agent": "SafeAgentFetcher/1.0",
                    "Accept": "application/json, text/plain, text/html",
                },
            )
            resp = conn.getresponse()

            if resp.status in REDIRECT_STATUSES:
                location = resp.getheader("Location")
                resp.read(1024)
                if not location:
                    raise SSRFBlockedError("Redirect response missing Location header")
                if hop >= max_redirects:
                    raise SSRFBlockedError(f"Exceeded max redirects ({max_redirects})")
                current_url = urljoin(current_url, location)
                continue

            body = resp.read(max_bytes + 1)
            if len(body) > max_bytes:
                raise SSRFBlockedError(f"Response exceeded max_bytes limit ({max_bytes})")

            return FetchResult(
                status=resp.status,
                final_url=current_url,
                pinned_ip=pinned_ip,
                body=body,
                redirects=hop,
            )
        finally:
            conn.close()

    raise SSRFBlockedError(f"Exceeded max redirects ({max_redirects})")
