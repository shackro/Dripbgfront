from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
from typing import Any

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import Settings
from app.operations_store import get_staff_user

bearer = HTTPBearer(auto_error=False)


def issue_token(user: dict[str, Any], secret: str, lifetime_seconds: int = 28_800) -> str:
    now = int(time.time())
    header = _encode({"alg": "HS256", "typ": "JWT"})
    payload = _encode({
        "sub": user["id"],
        "role": user["role"],
        "iat": now,
        "exp": now + lifetime_seconds,
    })
    signing_input = f"{header}.{payload}".encode()
    signature = hmac.new(secret.encode(), signing_input, hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64(signature)}"


def _encode(value: dict[str, Any]) -> str:
    return _b64(json.dumps(value, separators=(",", ":"), sort_keys=True).encode())


def _b64(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode()


def _decode(token: str, secret: str) -> dict[str, Any]:
    try:
        header, payload, signature = token.split(".")
        expected = hmac.new(secret.encode(), f"{header}.{payload}".encode(), hashlib.sha256).digest()
        if not hmac.compare_digest(expected, base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))):
            raise ValueError("Invalid signature.")
        claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        if not isinstance(claims, dict) or int(claims.get("exp", 0)) <= int(time.time()):
            raise ValueError("Expired token.")
        return claims
    except (ValueError, TypeError, json.JSONDecodeError, UnicodeDecodeError) as error:
        raise HTTPException(status_code=401, detail="Invalid or expired staff session.") from error


def get_current_staff(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> dict[str, Any]:
    settings: Settings = request.app.state.settings
    if not settings.operations_jwt_secret:
        raise HTTPException(status_code=503, detail="Staff authentication is not configured.")
    if not credentials:
        raise HTTPException(status_code=401, detail="Staff sign-in required.")
    claims = _decode(credentials.credentials, settings.operations_jwt_secret)
    user = get_staff_user(settings, str(claims.get("sub", "")))
    if not user or not user["active"]:
        raise HTTPException(status_code=401, detail="Staff account is inactive or no longer exists.")
    return user


def require_roles(*roles: str):
    def dependency(user: dict[str, Any] = Depends(get_current_staff)) -> dict[str, Any]:
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Your staff role cannot perform this action.")
        return user
    return dependency
