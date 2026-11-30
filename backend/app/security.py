from datetime import datetime, timedelta, timezone

import bcrypt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import Restaurant, User, UserRole
from app.utils import ResourceNotFoundError, UnauthorizedError

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(raw_password: str) -> str:
    return bcrypt.hashpw(raw_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(raw_password: str, hashed_password: str | None) -> bool:
    if not hashed_password:
        return False
    return bcrypt.checkpw(raw_password.encode("utf-8"), hashed_password.encode("utf-8"))


def create_access_token(subject: str, role: str) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    exp = now + timedelta(milliseconds=settings.jwt_expiration_ms)
    payload = {
        "sub": subject,
        "role": role,
        "iat": now,
        "exp": exp,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm="HS256")


def decode_access_token(token: str) -> dict:
    settings = get_settings()
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
    except jwt.PyJWTError as exc:
        raise UnauthorizedError("Invalid or expired token.") from exc


def find_user_by_identifier(db: Session, identifier: str) -> User:
    key = (identifier or "").strip()
    if not key:
        raise UnauthorizedError("Authentication required.")
    user = db.query(User).filter(or_(User.email == key, User.phone == key)).first()
    if not user:
        raise ResourceNotFoundError(f"User not found: {key}")
    return user


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or not credentials.credentials:
        raise UnauthorizedError("Authentication required.")
    payload = decode_access_token(credentials.credentials)
    subject = payload.get("sub")
    if not subject:
        raise UnauthorizedError("Invalid token subject.")
    return find_user_by_identifier(db, subject)


def require_admin(user: User) -> User:
    if user.role != UserRole.ADMIN:
        raise UnauthorizedError("Admin access required.")
    return user


def require_cafe_owner_or_admin(user: User, restaurant: Restaurant) -> User:
    if user.role == UserRole.ADMIN:
        return user
    if user.role == UserRole.RESTAURANT_OWNER and restaurant.owner_id == user.id:
        return user
    raise UnauthorizedError("Access denied: you do not own this cafe.")


def require_customer_or_admin(user: User) -> User:
    if user.role not in (UserRole.CUSTOMER, UserRole.ADMIN):
        raise UnauthorizedError("Customer or Admin access required.")
    return user
