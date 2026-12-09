from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.core.database import get_db
from src.core.security import create_access_token, verify_password
from src.features.admin.auth_schemas import StaffLoginInput, StaffRead, StaffTokenRead
from src.models.staff import Staff

router = APIRouter(prefix="/admin/auth", tags=["staff authentication"])


@router.post("/login", response_model=StaffTokenRead)
def staff_login(payload: StaffLoginInput, db: Session = Depends(get_db)) -> StaffTokenRead:
    staff = db.scalar(select(Staff).where(Staff.staff_id == payload.staff_id))
    if staff is None or not staff.is_active or not verify_password(
        payload.password, staff.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Staff ID or password was not recognized.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return StaffTokenRead(
        access_token=create_access_token(
            str(staff.id), staff.role.value, principal_type="staff"
        ),
        staff=StaffRead.model_validate(staff),
    )
