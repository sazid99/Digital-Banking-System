import os
import secrets

from dotenv import load_dotenv

load_dotenv()


def _csv_env(name: str, default: str) -> list[str]:
    return [value.strip() for value in os.getenv(name, default).split(",") if value.strip()]


DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dbs.sqlite3")
SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_urlsafe(48)
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "admin@northstar.com").strip().lower()
DEMO_OTP = os.getenv("DEMO_OTP", "482910")
APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
SEED_ADMIN = os.getenv("SEED_ADMIN", "false").strip().lower() in {"1", "true", "yes"}
CORS_ORIGINS = _csv_env("CORS_ORIGINS", "http://localhost:5173")
