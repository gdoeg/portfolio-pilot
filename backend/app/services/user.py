from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user import UserUpdate
from app.utils.security import get_password_hash


def update_current_user(db: Session, current_user: User, payload: UserUpdate) -> User:
    updates = payload.model_dump(exclude_unset=True)
    password = updates.pop("password", None)

    if "username" in updates:
        existing_user = (
            db.query(User)
            .filter(func.lower(User.username) == updates["username"].lower(), User.id != current_user.id)
            .first()
        )
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username is already taken",
            )

    for field_name, value in updates.items():
        if value is not None:
            setattr(current_user, field_name, value)

    if password:
        current_user.password_hash = get_password_hash(password)

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return current_user