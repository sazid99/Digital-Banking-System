import logging
import re

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from src.core.config import (
    ADMIN_BOOTSTRAP_ENABLED,
    ADMIN_BOOTSTRAP_EMAIL,
    ADMIN_BOOTSTRAP_FULL_NAME,
    ADMIN_BOOTSTRAP_PASSWORD,
    ADMIN_BOOTSTRAP_ROLE,
    ADMIN_BOOTSTRAP_STAFF_ID,
    APP_ENV,
    SEED_ADMIN,
)
from src.core.security import hash_password
from src.models.staff import Staff, StaffRole

logger = logging.getLogger(__name__)

LOCAL_DEMO_STAFF_ID = "10000001"
LOCAL_DEMO_PASSWORD = "LocalOnly-Admin-456"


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
    if db.scalar(select(Staff.id).where(Staff.staff_id == LOCAL_DEMO_STAFF_ID)) is not None:
        return

    db.add(
        Staff(
            staff_id=LOCAL_DEMO_STAFF_ID,
            full_name="Local Demo Administrator",
            hashed_password=hash_password(LOCAL_DEMO_PASSWORD),
            role=StaffRole.OWNER,
        )
    )
    db.commit()
    # This local-only account is never created when APP_ENV is production.
    logger.info("Local demo staff administrator created.")


def _bootstrap_production_admin(db: Session) -> None:
    if db.scalar(select(Staff.id).where(Staff.role.in_([StaffRole.OWNER, StaffRole.ADMIN]))) is not None:
        logger.info("Production admin bootstrap skipped; a staff administrator already exists.")
        return

    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{2,31}", ADMIN_BOOTSTRAP_STAFF_ID):
        raise RuntimeError("ADMIN_BOOTSTRAP_STAFF_ID must be 3 to 32 letters, digits, or dashes.")
    if not 2 <= len(ADMIN_BOOTSTRAP_FULL_NAME) <= 120:
        raise RuntimeError("ADMIN_BOOTSTRAP_FULL_NAME must be between 2 and 120 characters.")
    if not 12 <= len(ADMIN_BOOTSTRAP_PASSWORD) <= 72:
        raise RuntimeError("ADMIN_BOOTSTRAP_PASSWORD must be between 12 and 72 characters.")
    if len(ADMIN_BOOTSTRAP_PASSWORD.encode("utf-8")) > 72:
        raise RuntimeError("ADMIN_BOOTSTRAP_PASSWORD must be at most 72 UTF-8 bytes.")
    try:
        role = StaffRole(ADMIN_BOOTSTRAP_ROLE)
    except ValueError as error:
        raise RuntimeError("ADMIN_BOOTSTRAP_ROLE must be 'owner' or 'admin'.") from error

    if db.scalar(
        select(Staff.id).where(Staff.staff_id == ADMIN_BOOTSTRAP_STAFF_ID)
    ) is not None:
        raise RuntimeError("ADMIN_BOOTSTRAP_STAFF_ID is already in use.")

    db.add(
        Staff(
            staff_id=ADMIN_BOOTSTRAP_STAFF_ID,
            full_name=ADMIN_BOOTSTRAP_FULL_NAME,
            email=ADMIN_BOOTSTRAP_EMAIL or None,
            hashed_password=hash_password(ADMIN_BOOTSTRAP_PASSWORD),
            role=role,
        )
    )
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise RuntimeError(
            "Could not bootstrap staff administrator; verify the staff ID is unique."
        ) from error
    logger.info(
        "Production staff administrator created with staff ID %s. "
        "Disable admin bootstrap and remove its environment variables.",
        ADMIN_BOOTSTRAP_STAFF_ID,
    )
