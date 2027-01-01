"""Naive URL fetcher showing how string blocklists fail against SSRF bypasses."""

import urllib.request

BLOCKED_SUBSTRINGS = ("localhost", "127.0.0.1", "169.254.169.254")


def naive_fetch(url: str, timeout: float = 3.0) -> str:
    """Common mistake: check the raw URL string, then let urllib follow redirects."""
    lower = url.lower()
    if any(token in lower for token in BLOCKED_SUBSTRINGS):
        raise ValueError(f"Blocked substring in URL: {url}")

    with urllib.request.urlopen(url, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")
