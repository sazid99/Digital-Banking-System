import secrets

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.models.account import Account
from src.models.user import User


def new_customer_id(db: Session) -> str:
    # A non-zero first digit guarantees that every generated identifier has eight digits.
    for _ in range(10):
        candidate = secrets.choice("123456789") + "".join(
            secrets.choice("0123456789") for _ in range(7)
        )
        if db.scalar(select(User.id).where(User.customer_id == candidate)) is None:
            return candidate
    raise HTTPException(status_code=503, detail="Unable to allocate a customer ID")


def new_account_number(db: Session) -> str:
    for _ in range(10):
        candidate = "".join(secrets.choice("0123456789") for _ in range(10))
        if db.scalar(select(Account.id).where(Account.number == candidate)) is None:
            return candidate
    raise HTTPException(status_code=503, detail="Unable to allocate an account number")
