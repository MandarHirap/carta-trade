import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import Header, HTTPException

from models import AuthSession, PaperAccount, User, db


def ensure_db():
    if db.is_closed():
        db.connect()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000)
    return f"pbkdf2_sha256${salt}${digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, salt, expected = stored_hash.split("$", 2)
        if algorithm != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000)
        return hmac.compare_digest(digest.hex(), expected)
    except ValueError:
        return False


def create_session(user: User) -> str:
    token = secrets.token_urlsafe(48)
    AuthSession.create(
        user=user,
        token=token,
        expires_at=datetime.now(timezone.utc) + timedelta(days=14),
    )
    return token


def serialize_user(user: User) -> dict:
    account = PaperAccount.get(PaperAccount.user == user)
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "paperBalance": float(account.balance),
    }


def current_user(authorization: str = Header(default="")) -> User:
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")

    ensure_db()
    token = authorization.removeprefix("Bearer ").strip()
    session = AuthSession.get_or_none(AuthSession.token == token)
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")

    now = datetime.now(timezone.utc)
    expires_at = session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= now:
        session.delete_instance()
        raise HTTPException(status_code=401, detail="Session expired")

    return session.user
