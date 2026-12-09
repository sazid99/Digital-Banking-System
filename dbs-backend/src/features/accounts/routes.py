from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from src.core.account_numbers import new_account_number
from src.core.database import get_db
from src.core.dependencies import get_current_user
from src.features.accounts.schemas import (
    AccountCreate,
    AccountRead,
    BeneficiaryCreate,
    BeneficiaryRead,
    BeneficiaryUpdate,
)
from src.models.account import Account, AccountStatus
from src.models.beneficiary import Beneficiary
from src.models.user import User

router = APIRouter(prefix="/accounts", tags=["accounts"])
beneficiaries_router = APIRouter(prefix="/beneficiaries", tags=["beneficiaries"])


def _account_read(account: Account) -> AccountRead:
    return AccountRead(
        id=account.id,
        user_id=account.owner_id,
        account_number=account.number,
        account_type=account.type,
        balance=account.balance,
        status=account.status,
        created_at=account.created_at,
    )


@router.post("", response_model=AccountRead, status_code=status.HTTP_201_CREATED)
def create_account(
    payload: AccountCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Account:
    for _ in range(5):
        account = Account(number=new_account_number(db), owner_id=user.id, type=payload.type)
        db.add(account)
        try:
            db.commit()
            db.refresh(account)
            return _account_read(account)
        except IntegrityError:
            db.rollback()
    raise HTTPException(status_code=503, detail="Unable to allocate an account number")


@router.get("", response_model=list[AccountRead])
def list_accounts(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[AccountRead]:
    records = list(
        db.scalars(select(Account).where(Account.owner_id == user.id).order_by(Account.created_at)).all()
    )
    return [_account_read(account) for account in records]


@router.get("/me", response_model=AccountRead)
def get_my_account(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AccountRead:
    account = db.scalar(
        select(Account).where(Account.owner_id == user.id).order_by(Account.created_at, Account.id)
    )
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")
    return _account_read(account)


@router.get("/{account_id}", response_model=AccountRead)
def get_account(
    account_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AccountRead:
    account = db.scalar(select(Account).where(Account.id == account_id, Account.owner_id == user.id))
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")
    return _account_read(account)


def _beneficiary_read(beneficiary: Beneficiary) -> BeneficiaryRead:
    return BeneficiaryRead(
        id=beneficiary.id,
        beneficiary_account_number=beneficiary.beneficiary_account_number,
        nickname=beneficiary.nickname,
    )


@beneficiaries_router.post("", response_model=BeneficiaryRead, status_code=status.HTTP_201_CREATED)
def create_beneficiary(
    payload: BeneficiaryCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> BeneficiaryRead:
    account = db.scalar(
        select(Account).where(Account.number == payload.beneficiary_account_number)
    )
    if account is None or account.status != AccountStatus.ACTIVE:
        raise HTTPException(status_code=404, detail="Active account not found")
    if account.owner_id == user.id:
        raise HTTPException(status_code=422, detail="You cannot save your own account as a beneficiary")
    beneficiary = Beneficiary(
        user_id=user.id,
        beneficiary_account_number=account.number,
        nickname=payload.nickname,
    )
    db.add(beneficiary)
    try:
        db.commit()
        db.refresh(beneficiary)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="This beneficiary is already saved") from None
    return _beneficiary_read(beneficiary)


@beneficiaries_router.patch("/{beneficiary_id}", response_model=BeneficiaryRead)
def update_beneficiary(
    beneficiary_id: int,
    payload: BeneficiaryUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> BeneficiaryRead:
    beneficiary = db.scalar(
        select(Beneficiary).where(
            Beneficiary.id == beneficiary_id,
            Beneficiary.user_id == user.id,
        )
    )
    if beneficiary is None:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    beneficiary.nickname = payload.nickname
    db.commit()
    db.refresh(beneficiary)
    return _beneficiary_read(beneficiary)


@beneficiaries_router.get("", response_model=list[BeneficiaryRead])
def list_beneficiaries(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[BeneficiaryRead]:
    records = db.scalars(
        select(Beneficiary)
        .where(Beneficiary.user_id == user.id)
        .order_by(Beneficiary.created_at.desc())
    ).all()
    return [_beneficiary_read(item) for item in records]


@beneficiaries_router.delete("/{beneficiary_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_beneficiary(
    beneficiary_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Response:
    item = db.scalar(
        select(Beneficiary).where(
            Beneficiary.id == beneficiary_id,
            Beneficiary.user_id == user.id,
        )
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Beneficiary not found")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
