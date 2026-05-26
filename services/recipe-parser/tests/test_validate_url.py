from unittest.mock import patch

import pytest
import socket

from app.parsing import SSRFError, validate_url


def test_rejects_non_http_scheme():
    with pytest.raises(SSRFError, match="HTTP or HTTPS"):
        validate_url("ftp://example.com/recipe")


def _fake_resolve(ip: str):
    return lambda *a, **kw: [(socket.AF_INET, 0, 0, "", (ip, 0))]


class TestPrivateAddressBlocking:
    @patch("app.parsing.socket.getaddrinfo", _fake_resolve("127.0.0.1"))
    def test_rejects_loopback(self):
        with pytest.raises(SSRFError, match="private address"):
            validate_url("https://example.com")

    @patch("app.parsing.socket.getaddrinfo", _fake_resolve("10.0.0.1"))
    def test_rejects_private_class_a(self):
        with pytest.raises(SSRFError, match="private address"):
            validate_url("https://example.com")

    @patch("app.parsing.socket.getaddrinfo", _fake_resolve("192.168.1.1"))
    def test_rejects_private_class_c(self):
        with pytest.raises(SSRFError, match="private address"):
            validate_url("https://example.com")

    @patch("app.parsing.socket.getaddrinfo", _fake_resolve("169.254.0.1"))
    def test_rejects_link_local(self):
        with pytest.raises(SSRFError, match="private address"):
            validate_url("https://example.com")

    @patch("app.parsing.socket.getaddrinfo", _fake_resolve("93.184.216.34"))
    def test_allows_public_ip(self):
        validate_url("https://example.com")


def test_rejects_unresolvable_hostname():
    with pytest.raises(SSRFError, match="Could not resolve"):
        validate_url("https://this-hostname-does-not-exist-xyz123.example")


def test_rejects_url_with_no_hostname():
    with pytest.raises(SSRFError, match="no hostname"):
        validate_url("https:///path")
