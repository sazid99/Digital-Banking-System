import os
import secrets

from dotenv import load_dotenv

load_dotenv()


def _csv_env(name: str, default: str) -> list[str]:
    return [value.strip() for value in os.getenv(name, default).split(",") if value.strip()]


DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dbs.sqlite3")
SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_urlsafe(48)
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
DEMO_OTP = os.getenv("DEMO_OTP", "482910")
APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
DEMO_MODE = os.getenv("DEMO_MODE", "false").strip().lower() in {"1", "true", "yes"}
SEED_ADMIN = os.getenv("SEED_ADMIN", "false").strip().lower() in {"1", "true", "yes"}
ADMIN_BOOTSTRAP_ENABLED = (
    os.getenv("ADMIN_BOOTSTRAP_ENABLED", "false").strip().lower() in {"1", "true", "yes"}
)
ADMIN_BOOTSTRAP_STAFF_ID = os.getenv("ADMIN_BOOTSTRAP_STAFF_ID", "10000001").strip()
ADMIN_BOOTSTRAP_FULL_NAME = os.getenv("ADMIN_BOOTSTRAP_FULL_NAME", "Webebank Owner").strip()
ADMIN_BOOTSTRAP_EMAIL = os.getenv("ADMIN_BOOTSTRAP_EMAIL", "").strip().lower()
ADMIN_BOOTSTRAP_PASSWORD = os.getenv("ADMIN_BOOTSTRAP_PASSWORD", "")
ADMIN_BOOTSTRAP_ROLE = os.getenv("ADMIN_BOOTSTRAP_ROLE", "owner").strip().lower()
CORS_ORIGINS = _csv_env(
    "CORS_ORIGINS",
    "http://localhost:5173,https://webebank.netlify.app,https://webebank.vercel.app",
)
