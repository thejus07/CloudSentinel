"""Server-side single-admin authentication and HTTP-only session management."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from dataclasses import dataclass
from typing import Optional

from fastapi import Cookie, HTTPException, Response, status

SESSION_COOKIE_NAME = "cloudsentinel_session"
PBKDF2_ITERATIONS = 310_000
DEFAULT_SESSION_TTL_SECONDS = 12 * 3600
REMEMBER_ME_TTL_SECONDS = 7 * 24 * 3600


def hash_password(password: str, salt_hex: Optional[str] = None) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256."""
    salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${derived.hex()}"


def verify_password(password: str, encoded_hash: str) -> bool:
    """Verify a password against a stored PBKDF2-HMAC-SHA256 hash in constant time."""
    try:
        algorithm, iter_str, salt_hex, hash_hex = encoded_hash.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
    except (ValueError, TypeError):
        return False

    candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return hmac.compare_digest(candidate, expected)


@dataclass(frozen=True)
class AuthConfig:
    username: str
    password_hash: str
    session_secret: bytes
    cookie_secure: bool

    @classmethod
    def from_env(cls) -> "AuthConfig":
        env = os.getenv("CLOUDSENTINEL_ENV", "development").lower()
        username = os.getenv("CLOUDSENTINEL_ADMIN_USERNAME", "Admin")
        configured_hash = os.getenv("CLOUDSENTINEL_ADMIN_PASSWORD_HASH", "").strip()
        bootstrap_password = os.getenv("CLOUDSENTINEL_BOOTSTRAP_PASSWORD", "").strip()

        if configured_hash:
            password_hash = configured_hash
        elif bootstrap_password:
            password_hash = hash_password(bootstrap_password)
        elif env != "production":
            # Development bootstrap credential; never exposed to the client.
            password_hash = hash_password("Hello@123")
        else:
            raise RuntimeError(
                "Production mode requires CLOUDSENTINEL_ADMIN_PASSWORD_HASH or CLOUDSENTINEL_BOOTSTRAP_PASSWORD."
            )

        secret_str = os.getenv("CLOUDSENTINEL_SESSION_SECRET", "").strip()
        if not secret_str:
            if env == "production":
                raise RuntimeError("Production mode requires CLOUDSENTINEL_SESSION_SECRET.")
            secret_bytes = secrets.token_bytes(32)
        else:
            secret_bytes = secret_str.encode("utf-8")

        cookie_secure = os.getenv("CLOUDSENTINEL_COOKIE_SECURE", "false").lower() == "true"
        return cls(
            username=username,
            password_hash=password_hash,
            session_secret=secret_bytes,
            cookie_secure=cookie_secure,
        )


auth_config = AuthConfig.from_env()


def _sign_payload(payload_b64: str) -> str:
    sig = hmac.new(auth_config.session_secret, payload_b64.encode("ascii"), hashlib.sha256).digest()
    return base64.urlsafe_b64encode(sig).decode("ascii").rstrip("=")


def create_session_token(username: str, ttl_seconds: int) -> str:
    now = int(time.time())
    payload = {
        "sub": username,
        "role": "Principal SRE",
        "iat": now,
        "exp": now + ttl_seconds,
        "jti": secrets.token_hex(12),
    }
    raw = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    payload_b64 = base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")
    signature = _sign_payload(payload_b64)
    return f"{payload_b64}.{signature}"


def verify_session_token(token: str) -> Optional[dict]:
    if not token or "." not in token:
        return None
    try:
        payload_b64, sig = token.split(".", 1)
        expected_sig = _sign_payload(payload_b64)
        if not hmac.compare_digest(sig, expected_sig):
            return None
        padded = payload_b64 + "=" * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        if payload.get("sub") != auth_config.username:
            return None
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def authenticate_admin(username: str, password: str) -> bool:
    """Strictly verify the single permitted Admin account (exact case-sensitive match)."""
    username_ok = hmac.compare_digest(username.encode("utf-8"), auth_config.username.encode("utf-8"))
    password_ok = verify_password(password, auth_config.password_hash)
    return username_ok and password_ok


def set_session_cookie(response: Response, token: str, remember_me: bool) -> None:
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=REMEMBER_ME_TTL_SECONDS if remember_me else None,
        httponly=True,
        samesite="lax",
        secure=auth_config.cookie_secure,
        path="/",
    )


def clear_session_cookie(response: Response) -> None:
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        samesite="lax",
        secure=auth_config.cookie_secure,
        path="/",
    )


def require_admin(
    cloudsentinel_session: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> dict:
    """FastAPI dependency enforcing an authenticated Admin session."""
    if not cloudsentinel_session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    payload = verify_session_token(cloudsentinel_session)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or invalid.",
        )
    return {
        "username": payload["sub"],
        "role": payload.get("role", "Principal SRE"),
        "authenticated": True,
    }
