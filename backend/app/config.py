import os
from functools import lru_cache


class Settings:
    """Application settings loaded from environment variables with local defaults."""

    def __init__(self) -> None:
        raw_db_url = os.getenv("DATABASE_URL", "sqlite:///./cafepoint.db").strip()
        # Normalize Render/Heroku postgres:// URLs for SQLAlchemy 2.0
        if raw_db_url.startswith("postgres://"):
            raw_db_url = raw_db_url.replace("postgres://", "postgresql+psycopg2://", 1)
        elif raw_db_url.startswith("postgresql://"):
            raw_db_url = raw_db_url.replace("postgresql://", "postgresql+psycopg2://", 1)

        self.database_url: str = raw_db_url
        self.jwt_secret: str = os.getenv(
            "JWT_SECRET",
            "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970",
        )
        self.jwt_expiration_ms: int = int(os.getenv("JWT_EXPIRATION_MS", "86400000"))
        self.otp_expiry_minutes: int = int(os.getenv("OTP_EXPIRY_MINUTES", "5"))
        self.frontend_url: str = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")


@lru_cache
def get_settings() -> Settings:
    return Settings()
