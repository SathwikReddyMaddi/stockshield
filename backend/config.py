import os
import secrets
from urllib.parse import urlsplit

FLASK_ENV = os.getenv("FLASK_ENV", "development").lower()
PRODUCTION = FLASK_ENV == "production"
DEBUG = False


def setting(name, default):
    value = os.getenv(name, "").strip()
    if PRODUCTION and not value:
        raise RuntimeError(f"{name} is required in production")
    return value or default


def database_uri(url):
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg2://" + url[len(prefix):]
    return url


SQLALCHEMY_DATABASE_URI = database_uri(setting("DATABASE_URL", "sqlite:///stockshield.db"))
JWT_SECRET_KEY = setting("JWT_SECRET_KEY", secrets.token_hex(48))
SECRET_KEY = setting("SECRET_KEY", secrets.token_hex(48))
MAX_CONTENT_LENGTH = 1048576
RATELIMIT_STORAGE_URI = setting("LIMIT_STORAGE", "memory://")
CORS_ORIGINS = [s.strip().rstrip("/") for s in setting(
    "CORS_ORIGINS", os.getenv("FRONTEND_URL", "http://localhost:5173")
).split(",")]

if PRODUCTION:
    if min(len(JWT_SECRET_KEY), len(SECRET_KEY)) < 32 or JWT_SECRET_KEY == SECRET_KEY:
        raise RuntimeError("Provide two independent secrets of at least 32 characters")
    if not SQLALCHEMY_DATABASE_URI.startswith("postgresql+psycopg2://"):
        raise RuntimeError("Production requires PostgreSQL")
    if not RATELIMIT_STORAGE_URI.startswith(("redis://", "rediss://")):
        raise RuntimeError("Production requires shared Redis-compatible LIMIT_STORAGE")
    origin = urlsplit(CORS_ORIGINS[0])
    if (len(CORS_ORIGINS) != 1 or origin.scheme != "https" or not origin.hostname
        or origin.username or "*" in origin.netloc or origin.path or origin.query or origin.fragment):
        raise RuntimeError("CORS_ORIGINS must be the exact HTTPS frontend origin")
    SQLALCHEMY_ENGINE_OPTIONS = dict(pool_pre_ping=True, pool_size=3, max_overflow=2)