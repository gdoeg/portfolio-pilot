from fastapi import HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from app.models.user import User
from app.schemas.user import UserCreate, UserOut
from app.services.portfolio import create_user_portfolio
from app.utils.security import verify_password, get_password_hash, create_access_token
from sqlalchemy.orm import Session

class AuthService:
    def register_user(self, user: UserCreate, db: Session):
        # Check if user already exists
        existing = db.query(User).filter(User.email == user.email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        # Hash password
        hashed_password = get_password_hash(user.password)
        db_user = User(email=user.email, password_hash=hashed_password)
        db.add(db_user)
        db.flush()
        create_user_portfolio(db, db_user.id, commit=False)
        db.commit()
        db.refresh(db_user)
        return UserOut(id=db_user.id, email=db_user.email, cash_balance=db_user.cash_balance)

    def login_user(self, form_data: OAuth2PasswordRequestForm, db: Session):
        user = db.query(User).filter(User.email == form_data.username).first()
        if not user or not verify_password(form_data.password, user.password_hash):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
        # Generate JWT token
        access_token = create_access_token(data={"sub": user.email})
        return {"access_token": access_token, "token_type": "bearer"}
