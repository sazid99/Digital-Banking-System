from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from passlib.context import CryptContext

from src.core.config import ACCESS_TOKEN_EXPIRE_MINUTES, SECRET_KEY

pin_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_ALGORITHM = "HS256"


# The six-digit banking PIN is stored only as a bcrypt hash.
def hash_pin(pin: str) -> str:
    return pin_context.hash(pin)


def verify_pin(pin: str, hashed_pin: str) -> bool:
    return pin_context.verify(pin, hashed_pin)


def hash_password(password: str) -> str:
    return pin_context.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return pin_context.verify(password, hashed_password)


def create_access_token(subject: str, role: str, principal_type: str = "user") -> str:
    expires_at = datetime.now(UTC) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode(
        {"sub": subject, "role": role, "principal_type": principal_type, "exp": expires_at},
        SECRET_KEY,
        algorithm=JWT_ALGORITHM,
    )


def decode_access_token(token: str) -> dict[str, Any]:
    return jwt.decode(token, SECRET_KEY, algorithms=[JWT_ALGORITHM])
