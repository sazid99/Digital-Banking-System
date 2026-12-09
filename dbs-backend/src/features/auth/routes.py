from decimal import Decimal
from hmac import compare_digest

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from src.core.account_numbers import new_account_number, new_customer_id
from src.core.config import APP_ENV, DEMO_MODE, DEMO_OTP
from src.core.database import get_db
from src.core.dependencies import get_current_user
from src.core.security import create_access_token, hash_pin, verify_pin
from src.features.accounts.schemas import AccountRead
from src.features.auth.schemas import (
    LoginInput,
    RegistrationRead,
    RegisterInput,
    TokenRead,
    UserRead,
)
from src.models.account import Account, AccountStatus
from src.models.account import AccountType
from src.models.user import KycStatus, User, UserRole

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/register", response_model=RegistrationRead, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterInput, db: Session = Depends(get_db)) -> RegistrationRead:
    # Production registration is closed unless the host explicitly enables the public demo.
    if APP_ENV in {"prod", "production"} and not DEMO_MODE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Phone verification is not configured for production.",
        )
    if not compare_digest(payload.otp, DEMO_OTP):
        raise HTTPException(status_code=400, detail="The verification code is incorrect.")

    email = str(payload.email).lower() if payload.email else None
    if db.scalar(select(User.id).where(User.nid_number == payload.nid_number)) is not None:
        raise HTTPException(status_code=409, detail="This National ID is already registered.")
    if db.scalar(select(User.id).where(User.phone_number == payload.phone_number)) is not None:
        raise HTTPException(status_code=409, detail="This phone number is already registered.")
    if email and db.scalar(select(User.id).where(User.email == email)) is not None:
        raise HTTPException(status_code=409, detail="This email is already in use.")

    for _ in range(5):
        user = User(
            customer_id=new_customer_id(db),
            full_name=payload.full_name,
            nid_number=payload.nid_number,
            phone_number=payload.phone_number,
            date_of_birth=payload.date_of_birth,
            hashed_pin=hash_pin(payload.pin),
            kyc_status=KycStatus.PENDING,
            email=email,
            role=UserRole.USER,
        )
        account = Account(
            number=new_account_number(db),
            type=payload.account_type,
            balance=Decimal("1000.00"),
            status=AccountStatus.ACTIVE,
        )
        user.accounts.append(account)
        db.add(user)
        try:
            db.commit()
            db.refresh(user)
            db.refresh(account)
            return RegistrationRead(
                user=UserRead.model_validate(user),
                account=AccountRead(
                    id=account.id,
                    user_id=account.owner_id,
                    account_number=account.number,
                    account_type=account.type,
                    balance=account.balance,
                    status=account.status,
                    created_at=account.created_at,
                ),
            )
        except IntegrityError:
            db.rollback()
            if db.scalar(select(User.id).where(User.nid_number == payload.nid_number)) is not None:
                raise HTTPException(status_code=409, detail="This National ID is already registered.") from None
            if db.scalar(select(User.id).where(User.phone_number == payload.phone_number)) is not None:
                raise HTTPException(status_code=409, detail="This phone number is already registered.") from None
            if email and db.scalar(select(User.id).where(User.email == email)) is not None:
                raise HTTPException(status_code=409, detail="This email is already in use.") from None
    raise HTTPException(status_code=503, detail="Unable to allocate banking identifiers.")


@router.post("/login", response_model=TokenRead)
def login(payload: LoginInput, db: Session = Depends(get_db)) -> TokenRead:
    user = db.scalar(
        select(User).where(
            or_(User.customer_id == payload.identifier, User.phone_number == payload.identifier)
        )
    )
    if user is None or not verify_pin(payload.pin, user.hashed_pin) or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Customer ID or phone number and PIN were not recognized.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return TokenRead(
        access_token=create_access_token(str(user.id), user.role.value),
        user=UserRead.model_validate(user),
    )


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)) -> User:
    return user
