from fastapi import HTTPException, status, Depends
from fastapi.security import OAuth2PasswordRequestForm
from app.models.user import User
from app.schemas.user import UserCreate, UserOut
from app.core.database import SessionLocal
from app.utils.security import verify_password, get_password_hash, create_access_token
from sqlalchemy.orm import Session

class AuthService:
    def __init__(self):
        pass

    def get_db(self):
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()

    def register_user(self, user: UserCreate):
        db: Session = next(self.get_db())
        # Check if user already exists
        existing = db.query(User).filter(User.email == user.email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        # Hash password
        hashed_password = get_password_hash(user.password)
        db_user = User(email=user.email, password_hash=hashed_password)
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return UserOut(id=db_user.id, email=db_user.email)

    def login_user(self, form_data: OAuth2PasswordRequestForm):
        db: Session = next(self.get_db())
        user = db.query(User).filter(User.email == form_data.username).first()
        if not user or not verify_password(form_data.password, user.password_hash):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
        # Generate JWT token
        access_token = create_access_token(data={"sub": user.email})
        return {"access_token": access_token, "token_type": "bearer"}
