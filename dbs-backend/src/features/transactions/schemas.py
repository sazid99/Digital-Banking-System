from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import AliasChoices, BaseModel, Field, field_validator

from src.models.transaction import TransactionStatus, TransactionType


MoneyAmount = Annotated[Decimal, Field(gt=0, max_digits=14, decimal_places=2)]


class TransferCreate(BaseModel):
    receiver_account_number: str = Field(pattern=r"^[0-9]{10}$")
    amount: MoneyAmount
    description: str | None = Field(default=None, max_length=500)
    otp: str = Field(pattern=r"^\d{6}$")


class TransactionRequestCreate(BaseModel):
    transaction_type: TransactionType = Field(
        validation_alias=AliasChoices("transaction_type", "type")
    )
    amount: MoneyAmount
    description: str | None = Field(default=None, max_length=500)
    account_id: int | None = Field(default=None, gt=0)

    @field_validator("transaction_type")
    @classmethod
    def only_deposit_or_withdraw(cls, value: TransactionType) -> TransactionType:
        if value not in (TransactionType.DEPOSIT, TransactionType.WITHDRAW):
            raise ValueError("Only deposit and withdraw requests can be submitted")
        return value


class TransactionRead(BaseModel):
    id: int
    transaction_type: TransactionType
    status: TransactionStatus
    account_number: str | None = None
    sender_account_id: int | None = None
    receiver_account_id: int | None
    receiver_account_number: str | None = None
    amount: Decimal
    description: str | None
    created_at: datetime
    account_id: int | None = None
