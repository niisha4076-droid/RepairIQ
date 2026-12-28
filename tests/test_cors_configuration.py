import pytest
from fastapi.middleware.cors import CORSMiddleware

import backend.main as main


def test_allowed_origins_default_to_local_development_when_unset(monkeypatch):
    monkeypatch.delenv("REPAIRIQ_ALLOWED_ORIGINS", raising=False)

    assert main._get_allowed_origins() == [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]


def test_allowed_origins_parse_multiple_comma_separated_values(monkeypatch):
    monkeypatch.setenv(
        "REPAIRIQ_ALLOWED_ORIGINS",
        " https://repairiq-one.onrender.com, ,https://repairiq-two.example ",
    )

    assert main._get_allowed_origins() == [
        "https://repairiq-one.onrender.com",
        "https://repairiq-two.example",
    ]


@pytest.mark.parametrize(
    "configured_origins",
    ["*", "https://*.example.com"],
)
def test_allowed_origins_reject_wildcards(monkeypatch, configured_origins):
    monkeypatch.setenv("REPAIRIQ_ALLOWED_ORIGINS", configured_origins)

    with pytest.raises(ValueError, match="must not contain wildcard origins"):
        main._get_allowed_origins()


def test_cors_middleware_keeps_existing_policy_options():
    cors_middleware = next(
        middleware
        for middleware in main.app.user_middleware
        if middleware.cls is CORSMiddleware
    )

    assert cors_middleware.kwargs["allow_origins"] == main._get_allowed_origins()
    assert cors_middleware.kwargs["allow_credentials"] is False
    assert cors_middleware.kwargs["allow_methods"] == ["*"]
    assert cors_middleware.kwargs["allow_headers"] == ["*"]
