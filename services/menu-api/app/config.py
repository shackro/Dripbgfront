import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


@dataclass(frozen=True)
class Settings:
    strapi_url: str
    strapi_api_token: str | None
    restaurant_id: str | None
    cors_origins: tuple[str, ...]
    request_timeout_seconds: float
    operations_db_path: str = str(Path(__file__).resolve().parents[1] / "data" / "operations.sqlite3")
    operations_jwt_secret: str | None = None
    staff_admin_email: str | None = None
    staff_admin_password: str | None = None


@lru_cache
def get_settings() -> Settings:
    raw_origins = os.getenv(
        "MENU_API_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    try:
        timeout = float(os.getenv("STRAPI_TIMEOUT_SECONDS", "12"))
    except ValueError as error:
        raise ValueError("STRAPI_TIMEOUT_SECONDS must be a positive number.") from error
    if timeout <= 0:
        raise ValueError("STRAPI_TIMEOUT_SECONDS must be a positive number.")
    jwt_secret = os.getenv("OPERATIONS_JWT_SECRET") or None
    if jwt_secret and len(jwt_secret) < 32:
        raise ValueError("OPERATIONS_JWT_SECRET must contain at least 32 characters.")

    return Settings(
        strapi_url=os.getenv("STRAPI_URL", "http://127.0.0.1:1337").rstrip("/"),
        strapi_api_token=os.getenv("STRAPI_API_TOKEN") or None,
        restaurant_id=os.getenv(
            "MENU_RESTAURANT_ID",
            "47da0aad-679c-48b4-91e7-ef38d92c8ad0",
        ) or None,
        cors_origins=tuple(origin.strip() for origin in raw_origins.split(",") if origin.strip()),
        request_timeout_seconds=timeout,
        operations_db_path=os.getenv(
            "OPERATIONS_DB_PATH",
            str(Path(__file__).resolve().parents[1] / "data" / "operations.sqlite3"),
        ),
        operations_jwt_secret=jwt_secret,
        staff_admin_email=os.getenv("STAFF_ADMIN_EMAIL") or None,
        staff_admin_password=os.getenv("STAFF_ADMIN_PASSWORD") or None,
    )
