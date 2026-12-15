"""
Authentication and authorization: password hashing, JWT tokens, role checks
"""

import os
import logging
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
import jwt
from fastapi import Depends, HTTPException, WebSocketException, status
from fastapi.requests import HTTPConnection
from fastapi.security import OAuth2PasswordBearer
from fastapi.security.utils import get_authorization_scheme_param
from beanie import PydanticObjectId
from dotenv import load_dotenv

from ..models.user import User, UserRole

load_dotenv()
logger = logging.getLogger(__name__)

JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "480"))
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
if not JWT_SECRET_KEY:
    JWT_SECRET_KEY = secrets.token_urlsafe(64)
    logger.warning("JWT_SECRET_KEY is not set - using a random key; tokens will stop working after a restart")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), hashed_password.encode("utf-8"))
    except ValueError:
        return False


# Checked when the username doesn't exist, so response time doesn't reveal valid usernames
_DUMMY_HASH = hash_password(secrets.token_urlsafe(16))


async def authenticate_user(username: str, password: str) -> Optional[User]:
    user = await User.find_one(User.username == username)
    if not user:
        verify_password(password, _DUMMY_HASH)
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "username": user.username,
        "role": user.role.value,
        "iat": now,
        "exp": now + timedelta(minutes=JWT_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)


class BearerOrQueryToken(OAuth2PasswordBearer):
    """
    Reads the token from the `Authorization: Bearer` header. Browsers can't set
    headers on WebSocket connections, so WebSockets may pass `?token=` instead.
    Accepting HTTPConnection lets this dependency run for both HTTP and WebSocket routes.
    """

    async def __call__(self, conn: HTTPConnection) -> Optional[str]:
        scheme, token = get_authorization_scheme_param(conn.headers.get("Authorization"))
        if scheme.lower() == "bearer" and token:
            return token
        if conn.scope["type"] == "websocket":
            return conn.query_params.get("token")
        return None


oauth2_scheme = BearerOrQueryToken(tokenUrl="/api/v1/auth/login", auto_error=False)


def _auth_error(conn: HTTPConnection, status_code: int, detail: str) -> Exception:
    if conn.scope["type"] == "websocket":
        return WebSocketException(code=status.WS_1008_POLICY_VIOLATION, reason=detail)
    headers = {"WWW-Authenticate": "Bearer"} if status_code == status.HTTP_401_UNAUTHORIZED else None
    return HTTPException(status_code=status_code, detail=detail, headers=headers)


async def get_current_user(conn: HTTPConnection, token: Optional[str] = Depends(oauth2_scheme)) -> User:
    """Dependency: the logged-in user, or 401"""
    if not token:
        raise _auth_error(conn, status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = PydanticObjectId(payload["sub"])
    except jwt.ExpiredSignatureError:
        raise _auth_error(conn, status.HTTP_401_UNAUTHORIZED, "Session expired, please log in again")
    except Exception:
        raise _auth_error(conn, status.HTTP_401_UNAUTHORIZED, "Invalid authentication token")

    # Load the user on every request so disabling an account or changing a role applies immediately
    user = await User.get(user_id)
    if not user or not user.is_active:
        raise _auth_error(conn, status.HTTP_401_UNAUTHORIZED, "Account not found or disabled")
    return user


def require_roles(*roles: UserRole):
    """Dependency factory: allow only users with one of the given roles, otherwise 403"""

    async def checker(conn: HTTPConnection, user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            allowed = ", ".join(r.value for r in roles)
            raise _auth_error(conn, status.HTTP_403_FORBIDDEN, f"This action requires one of these roles: {allowed}")
        return user

    return checker


require_admin = require_roles(UserRole.ADMIN)
require_clinician = require_roles(UserRole.ADMIN, UserRole.DOCTOR)


async def ensure_admin_user() -> None:
    """Create the first admin account if there are no users yet"""
    if await User.count() > 0:
        return

    username = os.getenv("ADMIN_USERNAME", "admin")
    password = os.getenv("ADMIN_PASSWORD")
    generated = not password
    if generated:
        password = secrets.token_urlsafe(12)

    await User(
        username=username,
        full_name="Administrator",
        hashed_password=hash_password(password),
        role=UserRole.ADMIN,
    ).insert()

    if generated:
        logger.warning(
            "Created first admin account - username: %s  password: %s  "
            "(set ADMIN_PASSWORD to choose it yourself; change it after logging in)",
            username, password,
        )
    else:
        logger.info("Created first admin account '%s' from ADMIN_PASSWORD", username)
