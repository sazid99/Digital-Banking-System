from datetime import datetime
from decimal import Decimal

from pydantic import AliasChoices, BaseModel, Field

from src.models.account import AccountStatus, AccountType


class AccountCreate(BaseModel):
    type: AccountType = AccountType.SAVINGS


class AccountRead(BaseModel):
    id: int
    user_id: int
    account_number: str
    account_type: AccountType
    balance: Decimal
    status: AccountStatus
    created_at: datetime


class BeneficiaryCreate(BaseModel):
    beneficiary_account_number: str = Field(
        validation_alias=AliasChoices("beneficiary_account_number", "account_number"),
        pattern=r"^[0-9]{10}$",
    )
    nickname: str = Field(
        validation_alias=AliasChoices("nickname", "label"),
        min_length=1,
        max_length=80,
        strip_whitespace=True,
    )


class BeneficiaryUpdate(BaseModel):
    nickname: str = Field(min_length=1, max_length=80, strip_whitespace=True)


class BeneficiaryRead(BaseModel):
    id: int
    beneficiary_account_number: str
    nickname: str
