"""
Gets a token for the FHIR GraphQL gateway when a BACKEND signs in as a user (the notice sender, the AI agents).

ONE function does everything:

    from iam_token import get_iam_jwt
    token = get_iam_jwt()          # then:  headers={"Authorization": f"Bearer {token}"}

    # async code (the blocking calls run in a worker thread):
    token = await get_iam_jwt_async()

    # everything can be passed in instead of read from the settings below:
    token = get_iam_jwt(iam_url="https://iam.drgodly.com", email="svc@example.com", password="...")

Why this exists: there is no client-credentials flow yet. Until there is, a service signs in to IAM as an ordinary user
(one with the `backend-service` role, see bezs-iam/scripts/seed-backend-service-role.ts) and does what the console does:

    1. SIGN IN          POST {IAM}/api/auth/sign-in/email   -> a session token (valid for days)
    2. GET A JWT        GET  {IAM}/api/auth/token            -> a short-lived JWT (about 15 minutes), the one the gateway accepts

The session token is kept in a small file with its expiry, so the sign-in happens once, not on every call (IAM allows only
5 sign-ins a minute). The JWT is asked for again on every call, because it is short-lived. If the stored session is
missing, expired, or refused by IAM, the function signs in again by itself.

Try it from a terminal (prints who the token is for and when it expires, never the token itself):

    IAM_SERVICE_EMAIL=... IAM_SERVICE_PASSWORD=... python iam_token.py

Needs: `pip install httpx`. Python 3.10 or newer.

SECRETS: pass the password from the environment or a secret store, never write it in this file or in git. The session file
is as good as a password until it expires: keep it out of git and readable only by the service (this code creates it with
mode 0600). Use one session file per service user and run one process per file.

Errors: every failure is an `IamError` with a `kind`: not_configured, bad_login, two_factor, rate_limited, unavailable,
no_token. The message never contains the password or a token.
"""

from __future__ import annotations

import asyncio
import base64
import json
import os
import re
import sys
import time
from pathlib import Path
from urllib.parse import unquote

import httpx

# ----------------------------------------------------------------------------------------------------------------------
# Settings. These are the DEFAULTS of get_iam_jwt(); every one can also be passed as an argument.
# Change them here, or set the environment variable named in each line.
# ----------------------------------------------------------------------------------------------------------------------

#: Where IAM runs (no trailing slash).
IAM_URL = os.environ.get("IAM_URL", "https://iam.drgodly.com")

#: Better Auth's path on that server. Fixed.
IAM_AUTH_PATH = "/api/auth"

#: The service user's login. Leave empty here and set the environment variables (or pass arguments) instead.
SERVICE_EMAIL = os.environ.get("IAM_SERVICE_EMAIL", "")
SERVICE_PASSWORD = os.environ.get("IAM_SERVICE_PASSWORD", "")

#: Where the session token and its expiry are kept between calls. No file, or an unreadable one, means "sign in again".
SESSION_STORE_PATH = os.environ.get("IAM_SESSION_STORE", ".iam-session.json")

#: IAM's session lasts 7 days. Used only if IAM does not say how long this one lasts.
SESSION_FALLBACK_TTL_SECONDS = 6 * 24 * 60 * 60

#: A session that expires within this many seconds is treated as expired already (sign in early, never late).
SESSION_SAFETY_MARGIN_SECONDS = 300

#: Ask IAM for a new JWT on every call (what the console does). Set True to reuse one until shortly before it expires.
REUSE_JWT_UNTIL_EXPIRY = False
JWT_SAFETY_MARGIN_SECONDS = 30

#: Seconds to wait for IAM.
REQUEST_TIMEOUT_SECONDS = 10.0

# ----------------------------------------------------------------------------------------------------------------------


class IamError(Exception):
    """IAM refused or could not be reached. `kind` is one of: not_configured, bad_login, two_factor, rate_limited,
    unavailable, no_token."""

    def __init__(self, kind: str, message: str):
        super().__init__(message)
        self.kind = kind


# The one public function ----------------------------------------------------------------------------------------------

_jwt_cache: dict[tuple[str, str], tuple[str, float]] = {}


def get_iam_jwt(
    iam_url: str | None = None,
    email: str | None = None,
    password: str | None = None,
    *,
    session_store_path: str | os.PathLike[str] | None = None,
    reuse_jwt: bool | None = None,
) -> str:
    """
    A JWT for the gateway. Does everything: reuses the stored session, signs in when there is none (or it is expired or
    refused), and asks IAM for a fresh JWT.

    Every argument is optional and defaults to the setting at the top of this file (which reads the environment).

    Args:
        iam_url:            where IAM runs, for example "https://iam.drgodly.com".
        email, password:    the service user's login.
        session_store_path: the file that keeps the session between calls.
        reuse_jwt:          True to reuse a JWT until shortly before it expires (default: REUSE_JWT_UNTIL_EXPIRY).

    Raises:
        IamError: see the module text.
    """
    url = (iam_url or IAM_URL).rstrip("/")
    login_email = email if email is not None else SERVICE_EMAIL
    login_password = password if password is not None else SERVICE_PASSWORD
    store = Path(session_store_path or SESSION_STORE_PATH)
    reuse = REUSE_JWT_UNTIL_EXPIRY if reuse_jwt is None else reuse_jwt
    cache_key = (url, login_email)

    if reuse:
        cached = _jwt_cache.get(cache_key)
        if cached and cached[1] - JWT_SAFETY_MARGIN_SECONDS > time.time():
            return cached[0]

    # Step 1: a session (stored, or a fresh sign-in).
    session = _load_session(store)
    session_token = session["token"] if _session_is_usable(session) else _login(url, login_email, login_password, store)["token"]

    # Step 2: the JWT. If IAM no longer knows the session (ended on its side), forget it and sign in once more.
    response = _request_jwt(url, session_token)
    if response.status_code in (401, 403):
        _clear_session(store)
        response = _request_jwt(url, _login(url, login_email, login_password, store)["token"])
    if response.status_code == 429:
        raise IamError("rate_limited", "IAM is rate limiting token requests. Wait a moment.")
    if response.status_code >= 400:
        raise IamError("unavailable", f"IAM answered {response.status_code} when asked for a token.")

    body = _json(response)
    jwt = body.get("token") or body.get("jwt")
    if not jwt:
        raise IamError("no_token", "IAM answered without a token.")
    if reuse:
        _jwt_cache[cache_key] = (jwt, float(jwt_claims(jwt).get("exp", 0)))
    return jwt


async def get_iam_jwt_async(*args, **kwargs) -> str:
    """The same as get_iam_jwt, for async code: the blocking calls run in a worker thread."""
    return await asyncio.to_thread(get_iam_jwt, *args, **kwargs)


def jwt_claims(jwt: str) -> dict:
    """The claims of a JWT, WITHOUT verifying it (only for a token IAM just gave us; the gateway verifies it)."""
    try:
        payload = jwt.split(".")[1]
        return json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
    except (IndexError, ValueError):
        return {}


# Helpers --------------------------------------------------------------------------------------------------------------


def _load_session(store: Path) -> dict | None:
    """The stored session (`{"token": ..., "expires_at": <unix seconds>}`), or None if there is none or it is unreadable."""
    try:
        data = json.loads(store.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(data, dict) or not data.get("token") or not isinstance(data.get("expires_at"), (int, float)):
        return None
    return data


def _save_session(store: Path, token: str, expires_at: float) -> None:
    store.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps({"token": token, "expires_at": expires_at})
    # Create the file readable by this user only, from the start (no moment when others could read it).
    fd = os.open(store, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as handle:
        handle.write(payload)


def _clear_session(store: Path) -> None:
    try:
        store.unlink()
    except OSError:
        pass


def _session_is_usable(session: dict | None) -> bool:
    return bool(session) and session["expires_at"] - SESSION_SAFETY_MARGIN_SECONDS > time.time()


def _json(response: httpx.Response) -> dict:
    try:
        data = response.json()
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def _session_cookie_and_lifetime(response: httpx.Response) -> tuple[str | None, float | None]:
    """The signed session value and its lifetime in seconds, from the `Set-Cookie` header of the sign-in answer."""
    for header in response.headers.get_list("set-cookie"):
        match = re.match(r"\s*([^=;\s]*session_token)=([^;]*)", header, re.IGNORECASE)
        if not match:
            continue
        age = re.search(r"max-age=(\d+)", header, re.IGNORECASE)
        return unquote(match.group(2)), float(age.group(1)) if age else None
    return None, None


def _login(iam_url: str, email: str, password: str, store: Path) -> dict:
    """Signs in, stores the session and returns it."""
    if not email or not password:
        raise IamError("not_configured", "No email or password: set IAM_SERVICE_EMAIL and IAM_SERVICE_PASSWORD, or pass them.")
    try:
        response = httpx.post(
            f"{iam_url}{IAM_AUTH_PATH}/sign-in/email",
            json={"email": email, "password": password},
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
    except httpx.HTTPError as error:
        raise IamError("unavailable", f"IAM could not be reached ({type(error).__name__}).") from error

    if response.status_code == 429:
        raise IamError("rate_limited", "IAM allows 5 sign-ins a minute. Wait a minute; the stored session avoids this.")
    if response.status_code in (400, 401, 403):
        raise IamError("bad_login", f"IAM refused the sign-in ({response.status_code}). Check the email and password.")
    if response.status_code >= 400:
        raise IamError("unavailable", f"IAM answered {response.status_code} to the sign-in.")

    if _json(response).get("twoFactorRedirect"):
        raise IamError("two_factor", "This user has two-factor sign-in on. A service user must not.")

    # The bearer plugin puts the signed session token in this header; the same value is in the session cookie.
    cookie_value, lifetime = _session_cookie_and_lifetime(response)
    token = response.headers.get("set-auth-token") or cookie_value
    if not token:
        raise IamError("no_token", "IAM signed in but sent no session token.")

    expires_at = time.time() + (lifetime if lifetime else SESSION_FALLBACK_TTL_SECONDS)
    _save_session(store, token, expires_at)
    return {"token": token, "expires_at": expires_at}


def _request_jwt(iam_url: str, session_token: str) -> httpx.Response:
    try:
        return httpx.get(
            f"{iam_url}{IAM_AUTH_PATH}/token",
            headers={"Authorization": f"Bearer {session_token}", "Accept": "application/json"},
            timeout=REQUEST_TIMEOUT_SECONDS,
        )
    except httpx.HTTPError as error:
        raise IamError("unavailable", f"IAM could not be reached ({type(error).__name__}).") from error


# Try it from a terminal -----------------------------------------------------------------------------------------------


def _main() -> int:
    try:
        jwt = get_iam_jwt()
    except IamError as error:
        print(f"FAILED ({error.kind}): {error}")
        return 1
    claims = jwt_claims(jwt)
    expires = claims.get("exp")
    left = int(expires - time.time()) if expires else None
    permissions = claims.get("permissions") or []
    print("OK: got a gateway token")
    print(f"  user:         {claims.get('email', '?')}")
    print(f"  organisation: {claims.get('activeOrganizationId', '?')}")
    print(f"  permissions:  {len(permissions)}")
    print(f"  token expires in: {left if left is not None else '?'} seconds")
    session = _load_session(Path(SESSION_STORE_PATH))
    if session:
        print(f"  stored session valid for: {int(session['expires_at'] - time.time())} seconds ({SESSION_STORE_PATH})")
    if "--print" in sys.argv:
        print(jwt)  # only when asked: a token is a password for a few minutes
    return 0


if __name__ == "__main__":
    raise SystemExit(_main())
