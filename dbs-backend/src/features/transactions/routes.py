from hmac import compare_digest

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from src.core.database import get_db
from src.core.config import APP_ENV, DEMO_MODE, DEMO_OTP
from src.core.dependencies import get_current_user
from src.core.money import MAX_ACCOUNT_BALANCE
from src.features.transactions.schemas import (
    TransactionRead,
    TransactionRequestCreate,
    TransferCreate,
)
from src.models.account import Account, AccountStatus
from src.models.transaction import Transaction, TransactionStatus, TransactionType
from src.models.user import User

router = APIRouter(prefix="/transactions", tags=["transactions"])


def _read_transaction(
    db: Session,
    transaction: Transaction,
    user_id: int,
) -> TransactionRead:
    sender = (
        db.get(Account, transaction.sender_account_id)
        if transaction.sender_account_id is not None
        else None
    )
    receiver = (
        db.get(Account, transaction.receiver_account_id)
        if transaction.receiver_account_id is not None
        else None
    )
    visible_account = sender
    if sender is None or sender.owner_id != user_id:
        visible_account = receiver
    return TransactionRead(
        id=transaction.id,
        transaction_type=transaction.transaction_type,
        status=transaction.status,
        account_number=visible_account.number if visible_account else None,
        sender_account_id=transaction.sender_account_id,
        receiver_account_id=transaction.receiver_account_id,
        receiver_account_number=receiver.number if receiver else None,
        amount=transaction.amount,
        description=transaction.description,
        created_at=transaction.created_at,
        account_id=visible_account.id if visible_account else None,
    )


@router.post("/transfer", response_model=TransactionRead, status_code=status.HTTP_201_CREATED)
def transfer(
    payload: TransferCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TransactionRead:
    # Production transfers require a real OTP provider unless the public demo is enabled.
    if APP_ENV in {"prod", "production"} and not DEMO_MODE:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Transaction verification is not configured for production.",
        )
    if not compare_digest(payload.otp, DEMO_OTP):
        raise HTTPException(status_code=400, detail="The transaction verification code is incorrect.")

    receiver_id = db.scalar(
        select(Account.id).where(Account.number == payload.receiver_account_number)
    )
    if receiver_id is None:
        raise HTTPException(status_code=404, detail="Receiver account not found")
    sender_id = db.scalar(
        select(Account.id)
        .where(Account.owner_id == user.id, Account.status == AccountStatus.ACTIVE)
        .order_by(Account.id)
        .limit(1)
    )
    if sender_id is None:
        raise HTTPException(status_code=404, detail="No active account is available")
    if sender_id == receiver_id:
        raise HTTPException(status_code=422, detail="You cannot transfer to your own account")

    # Lock both accounts in primary-key order, then update and record in one commit.
    locked_accounts = list(
        db.scalars(
            select(Account)
            .where(Account.id.in_([sender_id, receiver_id]))
            .order_by(Account.id)
            .with_for_update()
        ).all()
    )
    accounts_by_id = {account.id: account for account in locked_accounts}
    sender = accounts_by_id.get(sender_id)
    receiver = accounts_by_id.get(receiver_id)
    if sender is None or sender.owner_id != user.id:
        raise HTTPException(status_code=404, detail="Sender account not found")
    if receiver is None:
        raise HTTPException(status_code=404, detail="Receiver account not found")
    if sender.status != AccountStatus.ACTIVE or receiver.status != AccountStatus.ACTIVE:
        raise HTTPException(status_code=409, detail="Both accounts must be active")
    if sender.balance < payload.amount:
        raise HTTPException(status_code=409, detail="Insufficient funds")
    if receiver.balance + payload.amount > MAX_ACCOUNT_BALANCE:
        raise HTTPException(status_code=409, detail="Receiver account balance limit would be exceeded")

    sender.balance -= payload.amount
    receiver.balance += payload.amount
    transaction = Transaction(
        transaction_type=TransactionType.TRANSFER,
        status=TransactionStatus.COMPLETED,
        sender_account_id=sender.id,
        receiver_account_id=receiver.id,
        amount=payload.amount,
        description=payload.description,
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return _read_transaction(db, transaction, user.id)


@router.post("/request", response_model=TransactionRead, status_code=status.HTTP_201_CREATED)
def request_transaction(
    payload: TransactionRequestCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TransactionRead:
    statement = select(Account).where(
        Account.owner_id == user.id,
        Account.status == AccountStatus.ACTIVE,
    )
    if payload.account_id is not None:
        statement = statement.where(Account.id == payload.account_id)
    account = db.scalar(statement.order_by(Account.id).limit(1))
    if account is None:
        raise HTTPException(status_code=404, detail="Active account not found")
    if payload.transaction_type == TransactionType.WITHDRAW and account.balance < payload.amount:
        raise HTTPException(status_code=409, detail="Insufficient funds for requested withdrawal")
    transaction = Transaction(
        transaction_type=payload.transaction_type,
        status=TransactionStatus.PENDING,
        sender_account_id=(
            account.id if payload.transaction_type == TransactionType.WITHDRAW else None
        ),
        receiver_account_id=(
            account.id if payload.transaction_type == TransactionType.DEPOSIT else None
        ),
        amount=payload.amount,
        description=payload.description,
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return _read_transaction(db, transaction, user.id)


@router.get("/history", response_model=list[TransactionRead])
def history(
    limit: int = 100,
    offset: int = 0,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[TransactionRead]:
    if offset < 0 or not 1 <= limit <= 200:
        raise HTTPException(status_code=422, detail="Invalid pagination")
    own_accounts = select(Account.id).where(Account.owner_id == user.id)
    records = db.scalars(
        select(Transaction)
        .where(
            or_(
                Transaction.sender_account_id.in_(own_accounts),
                Transaction.receiver_account_id.in_(own_accounts),
            )
        )
        .order_by(Transaction.created_at.desc(), Transaction.id.desc())
        .offset(offset)
        .limit(limit)
    ).all()
    return [_read_transaction(db, item, user.id) for item in records]
