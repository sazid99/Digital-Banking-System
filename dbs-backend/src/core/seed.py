import logging
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from src.core.config import ADMIN_EMAIL, APP_ENV, SEED_ADMIN
from src.core.security import hash_pin
from src.models.user import KycStatus, User, UserRole

logger = logging.getLogger(__name__)


def seed_admin(db: Session) -> None:
    if not SEED_ADMIN or APP_ENV in {"prod", "production"}:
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
            email=ADMIN_EMAIL,
            role=UserRole.ADMIN,
        )
    )
    db.commit()
    # These demo credentials are for local testing only; production seeding is disabled.
    logger.info("Initial admin account created.")
