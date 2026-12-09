import logging
import re
from datetime import date

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from src.core.config import (
    ADMIN_BOOTSTRAP_DATE_OF_BIRTH,
    ADMIN_BOOTSTRAP_ENABLED,
    ADMIN_BOOTSTRAP_FULL_NAME,
    ADMIN_BOOTSTRAP_NID_NUMBER,
    ADMIN_BOOTSTRAP_PHONE_NUMBER,
    ADMIN_BOOTSTRAP_PIN,
    ADMIN_EMAIL,
    APP_ENV,
    SEED_ADMIN,
)
from src.core.security import hash_pin
from src.models.user import KycStatus, User, UserRole

logger = logging.getLogger(__name__)


def seed_admin(db: Session) -> None:
    if APP_ENV in {"prod", "production"}:
        if ADMIN_BOOTSTRAP_ENABLED:
            _bootstrap_production_admin(db)
        else:
            logger.info("Production admin bootstrap skipped; it is disabled.")
        return
    if not SEED_ADMIN:
        logger.info("Admin seed skipped; it is disabled or the app is running in production.")
        return
    if db.scalar(select(User.id).where(User.customer_id == "10000001")) is not None:
        return
    db.add(
        User(
            full_name="System Administrator",
            customer_id="10000001",
            nid_number="10000000000000001",
            phone_number="01700000001",
            date_of_birth=date(1980, 1, 1),
            hashed_pin=hash_pin("123456"),
            kyc_status=KycStatus.VERIFIED,
            email=ADMIN_EMAIL or None,
            role=UserRole.ADMIN,
        )
    )
    db.commit()
    # These demo credentials are for local testing only; production seeding is disabled.
    logger.info("Initial admin account created.")


def _bootstrap_production_admin(db: Session) -> None:
    if db.scalar(select(User.id).where(User.role == UserRole.ADMIN)) is not None:
        logger.info("Production admin bootstrap skipped; an administrator already exists.")
        return

    required_settings = {
        "ADMIN_BOOTSTRAP_FULL_NAME": ADMIN_BOOTSTRAP_FULL_NAME,
        "ADMIN_BOOTSTRAP_NID_NUMBER": ADMIN_BOOTSTRAP_NID_NUMBER,
        "ADMIN_BOOTSTRAP_PHONE_NUMBER": ADMIN_BOOTSTRAP_PHONE_NUMBER,
        "ADMIN_BOOTSTRAP_DATE_OF_BIRTH": ADMIN_BOOTSTRAP_DATE_OF_BIRTH,
        "ADMIN_BOOTSTRAP_PIN": ADMIN_BOOTSTRAP_PIN,
    }
    missing_settings = [name for name, value in required_settings.items() if not value]
    if missing_settings:
        raise RuntimeError(
            "Admin bootstrap is enabled but required settings are missing: "
            + ", ".join(missing_settings)
        )
    if not 2 <= len(ADMIN_BOOTSTRAP_FULL_NAME) <= 120:
        raise RuntimeError("ADMIN_BOOTSTRAP_FULL_NAME must be between 2 and 120 characters.")
    if not re.fullmatch(r"(?:\d{10}|\d{17})", ADMIN_BOOTSTRAP_NID_NUMBER):
        raise RuntimeError("ADMIN_BOOTSTRAP_NID_NUMBER must contain 10 or 17 digits.")
    if not re.fullmatch(r"01[3-9]\d{8}", ADMIN_BOOTSTRAP_PHONE_NUMBER):
        raise RuntimeError("ADMIN_BOOTSTRAP_PHONE_NUMBER must be a valid 11-digit mobile number.")
    if not re.fullmatch(r"\d{6}", ADMIN_BOOTSTRAP_PIN):
        raise RuntimeError("ADMIN_BOOTSTRAP_PIN must contain exactly 6 digits.")
    try:
        date_of_birth = date.fromisoformat(ADMIN_BOOTSTRAP_DATE_OF_BIRTH)
    except ValueError as error:
        raise RuntimeError("ADMIN_BOOTSTRAP_DATE_OF_BIRTH must use YYYY-MM-DD format.") from error
    if date_of_birth >= date.today():
        raise RuntimeError("ADMIN_BOOTSTRAP_DATE_OF_BIRTH must be in the past.")

    if db.scalar(select(User.id).where(User.customer_id == "10000001")) is not None:
        raise RuntimeError("Reserved admin Customer ID 10000001 is already in use.")
    if db.scalar(select(User.id).where(User.nid_number == ADMIN_BOOTSTRAP_NID_NUMBER)) is not None:
        raise RuntimeError("Admin NID is already registered to another account.")
    if db.scalar(
        select(User.id).where(User.phone_number == ADMIN_BOOTSTRAP_PHONE_NUMBER)
    ) is not None:
        raise RuntimeError("Admin phone number is already registered to another account.")

    db.add(
        User(
            full_name=ADMIN_BOOTSTRAP_FULL_NAME,
            customer_id="10000001",
            nid_number=ADMIN_BOOTSTRAP_NID_NUMBER,
            phone_number=ADMIN_BOOTSTRAP_PHONE_NUMBER,
            date_of_birth=date_of_birth,
            hashed_pin=hash_pin(ADMIN_BOOTSTRAP_PIN),
            kyc_status=KycStatus.VERIFIED,
            email=ADMIN_EMAIL or None,
            role=UserRole.ADMIN,
        )
    )
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise RuntimeError(
            "Could not bootstrap admin; verify that its identity values are unique."
        ) from error
    logger.info(
        "Production admin account created with Customer ID 10000001. "
        "Disable admin bootstrap and remove its environment variables."
    )
