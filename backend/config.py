import os, secrets

SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///stockshield.db")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or secrets.token_hex(48)
MAX_CONTENT_LENGTH = 1048576
RATELIMIT_STORAGE_URI = os.getenv("LIMIT_STORAGE", "memory://")
