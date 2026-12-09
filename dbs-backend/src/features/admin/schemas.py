from decimal import Decimal

from pydantic import BaseModel, EmailStr

from src.models.account import AccountStatus, AccountType
from src.models.user import KycStatus, UserRole


class AccountSummary(BaseModel):
    id: int
    user_id: int
    account_number: str
    account_type: AccountType
    balance: Decimal
    status: AccountStatus


class AdminUserRead(BaseModel):
    id: int
    customer_id: str
    full_name: str
    phone_number: str
    # The admin view exposes email only when the customer provided one.
    email: EmailStr | None
    kyc_status: KycStatus
    role: UserRole
    is_active: bool
    account: AccountSummary | None


class AccountStatusInput(BaseModel):
    status: AccountStatus


class ApprovalInput(BaseModel):
    approved: bool
