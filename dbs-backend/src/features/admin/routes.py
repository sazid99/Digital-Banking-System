from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from src.core.database import get_db
from src.core.dependencies import require_admin
from src.core.money import MAX_ACCOUNT_BALANCE
from src.features.accounts.routes import _account_read
from src.features.accounts.schemas import AccountRead
from src.features.admin.schemas import (
    AccountStatusInput,
    AccountSummary,
    AdminUserRead,
    ApprovalInput,
)
from src.features.transactions.routes import _read_transaction
from src.features.transactions.schemas import TransactionRead
from src.models.account import Account, AccountStatus
from src.models.transaction import Transaction, TransactionStatus, TransactionType
from src.models.user import User

router = APIRouter(prefix="/admin", tags=["administration"], dependencies=[Depends(require_admin)])


@router.get("/users", response_model=list[AdminUserRead])
def list_users(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=200),
    db: Session = Depends(get_db),
) -> list[AdminUserRead]:
    users = db.scalars(
        select(User).order_by(User.created_at.desc(), User.id).offset(offset).limit(limit)
    ).all()
    accounts = db.scalars(
        select(Account).where(Account.owner_id.in_([user.id for user in users])).order_by(Account.id)
    ).all()
    account_by_owner: dict[int, Account] = {}
    for account in accounts:
        account_by_owner.setdefault(account.owner_id, account)
    return [
        AdminUserRead(
            id=user.id,
            customer_id=user.customer_id,
            full_name=user.full_name,
            phone_number=user.phone_number,
            email=user.email,
            kyc_status=user.kyc_status,
            role=user.role,
            is_active=user.is_active,
            account=(
                AccountSummary(
                    id=account_by_owner[user.id].id,
                    user_id=account_by_owner[user.id].owner_id,
                    account_number=account_by_owner[user.id].number,
                    account_type=account_by_owner[user.id].type,
                    balance=account_by_owner[user.id].balance,
                    status=account_by_owner[user.id].status,
                )
                if user.id in account_by_owner
                else None
            ),
        )
        for user in users
    ]


@router.get("/transactions/pending", response_model=list[TransactionRead])
def pending_transactions(
    db: Session = Depends(get_db),
) -> list[TransactionRead]:
    records = db.scalars(
        select(Transaction)
        .where(
            Transaction.status == TransactionStatus.PENDING,
            Transaction.transaction_type.in_([TransactionType.DEPOSIT, TransactionType.WITHDRAW]),
        )
        .order_by(Transaction.created_at, Transaction.id)
    ).all()
    results: list[TransactionRead] = []
    for record in records:
        account_id = record.sender_account_id or record.receiver_account_id
        account = db.get(Account, account_id) if account_id is not None else None
        if account is not None:
            results.append(_read_transaction(db, record, user_id=account.owner_id))
    return results


@router.patch("/transactions/{transaction_id}/approve", response_model=TransactionRead)
def approve_transaction(
    transaction_id: int,
    payload: ApprovalInput,
    db: Session = Depends(get_db),
) -> TransactionRead:
    transaction = db.scalar(
        select(Transaction).where(Transaction.id == transaction_id).with_for_update()
    )
    if transaction is None:
        raise HTTPException(status_code=404, detail="Transaction not found")
    if transaction.status != TransactionStatus.PENDING:
        raise HTTPException(status_code=409, detail="Transaction has already been reviewed")
    if transaction.transaction_type not in (TransactionType.DEPOSIT, TransactionType.WITHDRAW):
        raise HTTPException(status_code=409, detail="Only deposit and withdrawal requests can be reviewed")

    account_id = (
        transaction.receiver_account_id
        if transaction.transaction_type == TransactionType.DEPOSIT
        else transaction.sender_account_id
    )
    account = (
        db.scalar(select(Account).where(Account.id == account_id).with_for_update())
        if account_id is not None
        else None
    )
    if account is None or account.status != AccountStatus.ACTIVE:
        raise HTTPException(status_code=409, detail="The account is no longer active")
    now = datetime.now(UTC)

    if payload.approved:
        if transaction.transaction_type == TransactionType.DEPOSIT:
            if account.balance + transaction.amount > MAX_ACCOUNT_BALANCE:
                raise HTTPException(status_code=409, detail="Deposit would exceed the account balance limit")
            balance_update = update(Account).where(
                Account.id == account.id,
                Account.status == AccountStatus.ACTIVE,
                Account.balance <= MAX_ACCOUNT_BALANCE - transaction.amount,
            ).values(balance=Account.balance + transaction.amount)
        else:
            balance_update = update(Account).where(
                Account.id == account.id,
                Account.status == AccountStatus.ACTIVE,
                Account.balance >= transaction.amount,
            ).values(balance=Account.balance - transaction.amount)
        if db.execute(balance_update).rowcount != 1:
            raise HTTPException(status_code=409, detail="Account balance changed or is insufficient")
        next_status = TransactionStatus.COMPLETED
    else:
        next_status = TransactionStatus.REJECTED

    changed = db.execute(
        update(Transaction)
        .where(
            Transaction.id == transaction.id,
            Transaction.status == TransactionStatus.PENDING,
        )
        .values(status=next_status, reviewed_at=now)
        .execution_options(synchronize_session=False)
    )
    if changed.rowcount != 1:
        raise HTTPException(status_code=409, detail="Transaction has already been reviewed")

    transaction.status = next_status
    transaction.reviewed_at = now
    db.commit()
    db.refresh(transaction)
    return _read_transaction(db, transaction, account.owner_id)


@router.patch("/accounts/{account_id}/status", response_model=AccountRead)
def set_account_status(
    account_id: int,
    payload: AccountStatusInput,
    db: Session = Depends(get_db),
) -> AccountRead:
    account = db.scalar(select(Account).where(Account.id == account_id).with_for_update())
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found")
    account.status = payload.status
    db.commit()
    db.refresh(account)
    return _account_read(account)
