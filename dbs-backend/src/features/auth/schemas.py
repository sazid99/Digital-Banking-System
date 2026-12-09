from datetime import date

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from src.features.accounts.schemas import AccountRead
from src.models.account import AccountType
from src.models.user import KycStatus, UserRole


class RegisterInput(BaseModel):
    full_name: str = Field(min_length=2, max_length=120, strip_whitespace=True)
    nid_number: str = Field(pattern=r"^(?:\d{10}|\d{17})$")
    date_of_birth: date
    phone_number: str = Field(pattern=r"^01[3-9]\d{8}$")
    account_type: AccountType
    email: EmailStr | None = None
    # OTP and PIN are numeric strings so leading zeroes remain valid.
    otp: str = Field(pattern=r"^\d{6}$")
    pin: str = Field(pattern=r"^\d{6}$")

    @field_validator("date_of_birth")
    @classmethod
    def reject_future_birth_dates(cls, value: date) -> date:
        if value >= date.today():
            raise ValueError("Date of birth must be in the past")
        return value


class LoginInput(BaseModel):
    identifier: str = Field(pattern=r"^(?:\d{8}|01[3-9]\d{8})$")
    pin: str = Field(pattern=r"^\d{6}$")


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    customer_id: str
    full_name: str
    phone_number: str
    email: EmailStr | None
    role: UserRole
    is_active: bool
    kyc_status: KycStatus


class RegistrationRead(BaseModel):
    user: UserRead
    account: AccountRead


class TokenRead(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead
