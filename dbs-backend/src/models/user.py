from datetime import UTC, date, datetime
from enum import StrEnum

from sqlalchemy import Boolean, Date, DateTime, Enum, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.core.database import Base


class UserRole(StrEnum):
    USER = "user"
    ADMIN = "admin"


class KycStatus(StrEnum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    customer_id: Mapped[str] = mapped_column(String(8), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    nid_number: Mapped[str] = mapped_column(String(17), unique=True, index=True, nullable=False)
    phone_number: Mapped[str] = mapped_column(String(11), unique=True, index=True, nullable=False)
    date_of_birth: Mapped[date] = mapped_column(Date, nullable=False)
    hashed_pin: Mapped[str] = mapped_column(String(255), nullable=False)
    kyc_status: Mapped[KycStatus] = mapped_column(
        Enum(KycStatus), default=KycStatus.PENDING, nullable=False
    )
    # Email is optional and is reserved for electronic statements.
    email: Mapped[str | None] = mapped_column(String(254), unique=True, index=True)
    role: Mapped[UserRole] = mapped_column(Enum(UserRole), default=UserRole.USER, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(UTC))

    accounts: Mapped[list["Account"]] = relationship(back_populates="owner", cascade="all, delete-orphan")
