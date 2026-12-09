from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from src.models.staff import StaffRole


class StaffLoginInput(BaseModel):
    staff_id: str = Field(
        min_length=3,
        max_length=32,
        pattern=r"^[A-Za-z0-9][A-Za-z0-9_-]{2,31}$",
        strip_whitespace=True,
    )
    password: str = Field(min_length=12, max_length=72)

    @field_validator("password")
    @classmethod
    def limit_bcrypt_byte_length(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be at most 72 UTF-8 bytes.")
        return value


class StaffRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    staff_id: str
    full_name: str
    email: EmailStr | None
    role: StaffRole
    is_active: bool


class StaffTokenRead(BaseModel):
    access_token: str
    token_type: str = "bearer"
    staff: StaffRead
