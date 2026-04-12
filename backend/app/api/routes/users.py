from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.user import UserOut, UserUpdate
from app.services.user import update_current_user
from app.utils.security import get_current_user

router = APIRouter(tags=["users"])


@router.put("/me", response_model=UserOut)
def update_me(
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Update the authenticated user's profile."""
    return update_current_user(db, current_user, payload)