import os
import secrets

from dotenv import load_dotenv

load_dotenv()


def _csv_env(name: str, default: str) -> list[str]:
    return [value.strip() for value in os.getenv(name, default).split(",") if value.strip()]


DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dbs.sqlite3")
SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_urlsafe(48)
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()
DEMO_OTP = os.getenv("DEMO_OTP", "482910")
APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
SEED_ADMIN = os.getenv("SEED_ADMIN", "false").strip().lower() in {"1", "true", "yes"}
ADMIN_BOOTSTRAP_ENABLED = (
    os.getenv("ADMIN_BOOTSTRAP_ENABLED", "false").strip().lower() in {"1", "true", "yes"}
)
ADMIN_BOOTSTRAP_FULL_NAME = os.getenv("ADMIN_BOOTSTRAP_FULL_NAME", "").strip()
ADMIN_BOOTSTRAP_NID_NUMBER = os.getenv("ADMIN_BOOTSTRAP_NID_NUMBER", "").strip()
ADMIN_BOOTSTRAP_PHONE_NUMBER = os.getenv("ADMIN_BOOTSTRAP_PHONE_NUMBER", "").strip()
ADMIN_BOOTSTRAP_DATE_OF_BIRTH = os.getenv("ADMIN_BOOTSTRAP_DATE_OF_BIRTH", "").strip()
ADMIN_BOOTSTRAP_PIN = os.getenv("ADMIN_BOOTSTRAP_PIN", "").strip()
CORS_ORIGINS = _csv_env("CORS_ORIGINS", "http://localhost:5173")
