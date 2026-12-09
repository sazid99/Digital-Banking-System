from datetime import UTC, datetime
from decimal import Decimal
from enum import StrEnum

from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from src.core.database import Base


class AccountType(StrEnum):
    SAVINGS = "savings"
    CURRENT = "current"


class AccountStatus(StrEnum):
    ACTIVE = "active"
    FROZEN = "frozen"


class Account(Base):
    __tablename__ = "accounts"

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[str] = mapped_column("account_number", String(10), unique=True, index=True, nullable=False)
    owner_id: Mapped[int] = mapped_column(
        "user_id", ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    type: Mapped[AccountType] = mapped_column(
        "account_type", Enum(AccountType), default=AccountType.SAVINGS, nullable=False
    )
    balance: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=Decimal("0.00"), nullable=False)
    status: Mapped[AccountStatus] = mapped_column(Enum(AccountStatus), default=AccountStatus.ACTIVE, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(UTC))

    owner: Mapped["User"] = relationship(back_populates="accounts")
